/**
 * 玩法 Spec 本地数据层（Task 1 模型 + Tasks 2–7 MVP）
 * 使用 localStorage；登录后可再对接后端同步。
 */
(function () {
    const KEY = 'hotpot_play_spec_v1';
    const DAY_MS = 24 * 60 * 60 * 1000;

    const LEVEL_THRESHOLDS = [0, 120, 320, 640, 1000, 1500, 2200, 3000, 4000, 5200];

    const EXP_RULES = {
        graph_node_daily: 12,
        encyclopedia_open: 8,
        quiz_correct_easy: 5,
        quiz_correct_mid: 10,
        quiz_correct_hard: 16,
        diy_save_first: 22,
        cook_timer_complete: 6,
        report_generate: 15
    };

    const defaultState = () => ({
        version: 1,
        exp: 0,
        seenQuestionAt: {},
        lastDailyQuizDay: null,
        streakDays: 0,
        encyclopediaOpens: 0,
        uniqueGraphNodes: {},
        paths: [],
        events: [],
        recipes: [],
        quizSessions: [],
        favorites: [],
        reports: [],
        cookTimerFinishes: 0,
        badges: []
    });

    function loadRaw() {
        try {
            const t = localStorage.getItem(KEY);
            if (!t) return defaultState();
            const o = JSON.parse(t);
            return { ...defaultState(), ...o, badges: o.badges || [] };
        } catch {
            return defaultState();
        }
    }

    function saveRaw(s) {
        localStorage.setItem(KEY, JSON.stringify(s));
    }

    function todayStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function uid() {
        return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    }

    function pruneSeenQuestions(s) {
        const now = Date.now();
        const o = { ...s.seenQuestionAt };
        Object.keys(o).forEach((k) => {
            if (now - o[k] > DAY_MS) delete o[k];
        });
        s.seenQuestionAt = o;
    }

    function calcLevel(exp) {
        let lv = 1;
        for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
            if (exp >= LEVEL_THRESHOLDS[i]) {
                lv = i + 1;
                break;
            }
        }
        return Math.min(lv, LEVEL_THRESHOLDS.length);
    }

    function nextLevelExp(exp) {
        const lv = calcLevel(exp);
        if (lv >= LEVEL_THRESHOLDS.length) return null;
        return LEVEL_THRESHOLDS[lv];
    }

    function grantBadge(s, id, name) {
        if (s.badges.includes(id)) return null;
        s.badges.push(id);
        return { id, name, at: Date.now() };
    }

    function recomputeBadges(s) {
        const out = [];
        const uniqNodes = Object.keys(s.uniqueGraphNodes || {}).length;
        if (uniqNodes >= 15) {
            const g = grantBadge(s, 'graph_maestro', '图谱达人');
            if (g) out.push(g);
        }
        if ((s.encyclopediaOpens || 0) >= 8) {
            const g = grantBadge(s, 'scholar', '火锅学者');
            if (g) out.push(g);
        }
        if ((s.recipes || []).length >= 2) {
            const g = grantBadge(s, 'diy_lab', '底料实验家');
            if (g) out.push(g);
        }
        const best = Math.max(0, ...(s.quizSessions || []).map((q) => q.score || 0));
        if (best >= 8) {
            const g = grantBadge(s, 'quiz_king', '火锅答题王');
            if (g) out.push(g);
        }
        return out;
    }

    const api = {
        load() {
            return loadRaw();
        },

        persist(s) {
            pruneSeenQuestions(s);
            saveRaw(s);
        },

        recordEvent(type, payload) {
            const s = loadRaw();
            s.events = s.events || [];
            s.events.unshift({ type, payload, at: Date.now() });
            s.events = s.events.slice(0, 500);
            saveRaw(s);
        },

        addExp(amount, reason, dedupeKey) {
            const s = loadRaw();
            if (dedupeKey) {
                const dk = `_dedupe_${dedupeKey}`;
                const last = s[dk];
                if (last && Date.now() - last < DAY_MS) {
                    this.persist(s);
                    return { exp: s.exp, gained: 0, deduped: true };
                }
                s[dk] = Date.now();
            }
            s.exp = Math.max(0, (s.exp || 0) + amount);
            this.recordEvent('exp_gain', { amount, reason, total: s.exp });
            const newBadges = recomputeBadges(s);
            saveRaw(s);
            return { exp: s.exp, gained: amount, newBadges };
        },

        getLevelInfo() {
            const s = loadRaw();
            const exp = s.exp || 0;
            const level = calcLevel(exp);
            const curFloor = LEVEL_THRESHOLDS[level - 1] || 0;
            const next = nextLevelExp(exp);
            const pct = next == null ? 100 : Math.min(100, ((exp - curFloor) / (next - curFloor)) * 100);
            return { exp, level, nextLevelExp: next, progressPct: pct };
        },

        canUseQuestionToday(qid) {
            const s = loadRaw();
            pruneSeenQuestions(s);
            const t = s.seenQuestionAt[qid];
            if (!t) return true;
            return Date.now() - t > DAY_MS;
        },

        markQuestionUsed(qid) {
            const s = loadRaw();
            s.seenQuestionAt[qid] = Date.now();
            saveRaw(s);
        },

        recordGraphNodeVisit(nodeId, label) {
            const s = loadRaw();
            const id = String(nodeId);
            s.uniqueGraphNodes = s.uniqueGraphNodes || {};
            const first = !s.uniqueGraphNodes[id];
            s.uniqueGraphNodes[id] = { label, at: Date.now() };
            saveRaw(s);
            let gained = 0;
            if (first) {
                const r = this.addExp(EXP_RULES.graph_node_daily, 'graph_node', `graph_${id}_${todayStr()}`);
                gained = r.gained || 0;
            }
            this.recordEvent('graph_visit', { nodeId: id, label });
            return { first, gained };
        },

        recordPath(fromId, toId) {
            const s = loadRaw();
            s.paths = s.paths || [];
            s.paths.unshift({
                from: String(fromId),
                to: String(toId),
                at: Date.now()
            });
            s.paths = s.paths.slice(0, 50);
            this.recordEvent('path', { from: fromId, to: toId });
            saveRaw(s);
        },

        recordEncyclopediaOpen(title) {
            const s = loadRaw();
            s.encyclopediaOpens = (s.encyclopediaOpens || 0) + 1;
            saveRaw(s);
            this.addExp(EXP_RULES.encyclopedia_open, 'encyclopedia', `ency_${todayStr()}`);
            this.recordEvent('encyclopedia', { title });
        },

        recordCookFinish(foodId) {
            const s = loadRaw();
            s.cookTimerFinishes = (s.cookTimerFinishes || 0) + 1;
            saveRaw(s);
            this.addExp(EXP_RULES.cook_timer_complete, 'cook_timer', `cook_${todayStr()}`);
            this.recordEvent('cook_timer', { foodId });
        },

        saveRecipe(rec) {
            const s = loadRaw();
            s.recipes = s.recipes || [];
            const id = rec.id || uid();
            const row = {
                id,
                name: rec.name,
                note: rec.note || '',
                public: !!rec.public,
                chili: rec.chili,
                pepper: rec.pepper,
                fat: rec.fat,
                spicy: rec.spicy,
                numb: rec.numb,
                summary: rec.summary || '',
                createdAt: rec.createdAt || Date.now()
            };
            const idx = s.recipes.findIndex((r) => r.id === id);
            const isNew = idx < 0;
            if (idx >= 0) s.recipes[idx] = row;
            else s.recipes.unshift(row);
            saveRaw(s);
            if (isNew) {
                this.addExp(EXP_RULES.diy_save_first, 'diy_save', `diy_${id}`);
            }
            this.recordEvent('recipe_save', { id });
            const s2 = loadRaw();
            recomputeBadges(s2);
            saveRaw(s2);
            return row;
        },

        deleteRecipe(id) {
            const s = loadRaw();
            s.recipes = (s.recipes || []).filter((r) => r.id !== id);
            saveRaw(s);
        },

        saveQuizSession(session) {
            const s = loadRaw();
            s.quizSessions = s.quizSessions || [];
            s.quizSessions.unshift(session);
            s.quizSessions = s.quizSessions.slice(0, 80);
            const day = todayStr();
            if (s.lastDailyQuizDay !== day) {
                if (s.lastDailyQuizDay) {
                    const y = new Date(s.lastDailyQuizDay);
                    const t = new Date(day);
                    const diff = (t - y) / DAY_MS;
                    s.streakDays = diff === 1 ? (s.streakDays || 0) + 1 : 1;
                } else s.streakDays = 1;
                s.lastDailyQuizDay = day;
            }
            recomputeBadges(s);
            saveRaw(s);
        },

        addFavorite(item) {
            const s = loadRaw();
            s.favorites = s.favorites || [];
            if (s.favorites.some((f) => f.type === item.type && f.ref === item.ref)) return;
            s.favorites.unshift({ ...item, at: Date.now() });
            s.favorites = s.favorites.slice(0, 200);
            saveRaw(s);
        },

        removeFavorite(type, ref) {
            const s = loadRaw();
            s.favorites = (s.favorites || []).filter((f) => !(f.type === type && f.ref === ref));
            saveRaw(s);
        },

        aggregateReportData() {
            const s = loadRaw();
            const nodes = Object.entries(s.uniqueGraphNodes || {}).map(([id, v]) => ({
                id,
                label: v.label
            }));
            const typeGuess = () => {
                const c = { food: 0, place: 0, shop: 0, skill: 0 };
                nodes.forEach((n) => {
                    const L = (n.label || '').toString();
                    if (/技艺|七上八下|炒料|火锅/.test(L)) c.skill++;
                    else if (/店|火锅$/.test(L)) c.shop++;
                    else if (/市|区|县|州|镇/.test(L)) c.place++;
                    else c.food++;
                });
                return c;
            };
            return {
                generatedAt: Date.now(),
                uniqueGraphCount: nodes.length,
                graphVisitTotal: nodes.length,
                pathCount: (s.paths || []).length,
                typeDist: typeGuess(),
                quizSessions: (s.quizSessions || []).length,
                quizBest: Math.max(0, ...(s.quizSessions || []).map((q) => q.score || 0)),
                recipes: (s.recipes || []).map((r) => ({
                    name: r.name,
                    ratio: `${r.chili}%辣 ${r.pepper}%麻 ${r.fat}%油`
                })),
                highlights: [
                    nodes.length > 5 ? '你常从「食材」节点展开探索' : '多点点图谱里的店铺与产地节点',
                    (s.quizSessions || []).length ? '继续保持答题习惯，解锁更多成就' : '试试每日 10 题，累积火锅知识 EXP',
                    (s.recipes || []).length ? '你的底料配方已可写入探索报告' : '在底料 DIY 里保存首个配方，生成报告会更丰富'
                ]
            };
        },

        createReport() {
            const s = loadRaw();
            const data = this.aggregateReportData();
            const id = uid();
            const base =
                typeof location !== 'undefined' ? location.href.replace(/[^/]*$/, '') : '';
            const row = {
                id,
                ...data,
                shareUrl: `${base}report-view.html?id=${encodeURIComponent(id)}`
            };
            s.reports = s.reports || [];
            s.reports.unshift(row);
            s.reports = s.reports.slice(0, 30);
            saveRaw(s);
            this.addExp(EXP_RULES.report_generate, 'report', `report_${todayStr()}`);
            this.recordEvent('report', { id });
            const s2 = loadRaw();
            recomputeBadges(s2);
            saveRaw(s2);
            return row;
        },

        getReport(id) {
            const s = loadRaw();
            return (s.reports || []).find((r) => r.id === id) || null;
        },

        listBadges() {
            const s = loadRaw();
            const defs = [
                { id: 'graph_maestro', name: '图谱达人', desc: '累计探索不同图谱节点 ≥15' },
                { id: 'scholar', name: '火锅学者', desc: '百科/详情访问累计 ≥8' },
                { id: 'diy_lab', name: '底料实验家', desc: '保存配方 ≥2' },
                { id: 'quiz_king', name: '火锅答题王', desc: '单场答对 ≥8' }
            ];
            return defs.map((d) => ({ ...d, unlocked: (s.badges || []).includes(d.id) }));
        }
    };

    window.hotpotPlaySpecStore = api;
})();
