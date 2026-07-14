/**
 * graph-explorer.html 的 Alpine 状态：从后端拉取 Neo4j 子图并手动渲染 SVG。
 * 这里避免在 SVG 内直接使用 Alpine 的 x-for，规避命名空间和作用域问题。
 */
document.addEventListener('alpine:init', () => {
    Alpine.data('graphExplorerPage', () => ({
        svgNs: 'http://www.w3.org/2000/svg',
        isFileProtocol: typeof window !== 'undefined' && window.location.protocol === 'file:',
        mode: 'explore',
        showFilters: true,
        showDetail: false,
        selectedEntity: null,
        isGuided: false,
        guidedStory: '',
        showToast: false,
        toastMsg: '',
        showViewAll: false,
        noiseReduction: false,
        /** 搜索框 */
        searchQuery: '',
        searchOpen: false,
        /** 类型过滤（对应功能文档 4.3） */
        filterFood: true,
        filterLocation: true,
        filterRestaurant: true,
        filterTechnique: true,
        filterFigure: true,
        /** 子图深度 1–3 */
        subgraphDepth: 3,
        /** 标签策略：all | focus | near */
        labelPolicy: 'focus',
        /** 路径发现 */
        pathFromInput: '毛肚',
        pathToInput: '',
        pathMaxHops: 8,
        pathResult: null,
        pathViewActive: false,
        pathHighlightAllEdges: false,
        /** 进入路径子图前保存的中心，用于「恢复全图」 */
        _savedGraphCenter: 'f1',
        /** 扩展：邻居过多时分批合并 */
        lastExpandNodeId: null,
        /** 撤销栈（本地快照） */
        _undoStack: [],
        entities: [],
        edges: [],
        centerNodeId: null,
        loading: true,
        loadError: null,
        canvasW: 900,
        canvasH: 640,
        resizeHandler: null,
        /** 画布平移（与 graphWorld transform 一致，单位同 viewBox） */
        panX: 0,
        panY: 0,
        zoom: 1,
        graphPanning: false,
        _selectClickTimer: null,
        _panning: false,
        _panLastClient: null,
        _draggingEntity: null,
        _dragGrab: null,
        _dragMoved: false,
        _dragStartPos: null,
        /** 拖拽刚结束时抑制一次误触发的 click 选中 */
        _suppressClickUntil: 0,

        typeFilterOn(entityType) {
            const t = String(entityType || '').toUpperCase();
            if (t === 'FOOD') return this.filterFood;
            if (t === 'LOCATION') return this.filterLocation;
            if (t === 'RESTAURANT') return this.filterRestaurant;
            if (t === 'TECHNIQUE') return this.filterTechnique;
            if (t === 'FIGURE') return this.filterFigure;
            return true;
        },

        filteredEntities() {
            return (this.entities || []).filter((e) => this.typeFilterOn(e.type));
        },

        filteredEdges() {
            const ids = new Set(this.filteredEntities().map((e) => String(e.id)));
            return (this.edges || []).filter(
                (e) => ids.has(String(e.source)) && ids.has(String(e.target))
            );
        },

        neighborIdSet() {
            const s = new Set();
            if (!this.selectedEntity) return s;
            const id = String(this.selectedEntity.id);
            for (const e of this.edges || []) {
                if (String(e.source) === id) s.add(String(e.target));
                if (String(e.target) === id) s.add(String(e.source));
            }
            return s;
        },

        searchHits() {
            const q = (this.searchQuery || '').trim().toLowerCase();
            if (q.length < 1) return [];
            return (this.entities || [])
                .filter((e) => {
                    const id = String(e.id).toLowerCase();
                    const lab = String(e.label || '').toLowerCase();
                    return id.includes(q) || lab.includes(q);
                })
                .slice(0, 20);
        },

        pushUndoSnapshot() {
            if (!this._undoStack) this._undoStack = [];
            this._undoStack.push({
                entities: JSON.parse(JSON.stringify(this.entities || [])),
                edges: JSON.parse(JSON.stringify(this.edges || [])),
                centerNodeId: this.centerNodeId,
                panX: this.panX,
                panY: this.panY,
                zoom: this.zoom,
                pathViewActive: this.pathViewActive,
                pathResult: this.pathResult ? JSON.parse(JSON.stringify(this.pathResult)) : null
            });
            if (this._undoStack.length > 12) this._undoStack.shift();
        },

        undoView() {
            const s = this._undoStack?.pop();
            if (!s) {
                this.toastMsg = '没有可撤销的操作';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 2000);
                return;
            }
            this.entities = s.entities;
            this.edges = s.edges;
            this.centerNodeId = s.centerNodeId;
            this.panX = s.panX;
            this.panY = s.panY;
            this.zoom = s.zoom;
            this.pathViewActive = s.pathViewActive;
            this.pathResult = s.pathResult;
            this.pathHighlightAllEdges = !!s.pathViewActive;
            this.$nextTick(() => this.renderGraph());
        },

        relayoutCurrent(centerId) {
            const nodes = (this.entities || []).map((e) => ({
                id: e.id,
                label: e.label,
                labels:
                    e.labels && e.labels.length
                        ? e.labels
                        : [window.graphApi.primaryLabelFromEntityType(e.type)],
                desc: e.desc || '',
                popularity: e.popularity || 0
            }));
            const links = (this.edges || []).map((e) => ({
                source: String(e.source),
                target: String(e.target),
                type: e.relType || 'RELATED',
                weight: e.weight
            }));
            const { entities, edges } = window.graphApi.layoutSubgraph(
                nodes,
                links,
                this.canvasW,
                this.canvasH,
                centerId
            );
            this.entities = entities;
            this.edges = edges;
            this.centerNodeId = centerId;
        },

        bfsWithinHops(startId, hops) {
            const sid = String(startId);
            const adj = new Map();
            for (const e of this.edges || []) {
                const a = String(e.source);
                const b = String(e.target);
                if (!adj.has(a)) adj.set(a, []);
                if (!adj.has(b)) adj.set(b, []);
                adj.get(a).push(b);
                adj.get(b).push(a);
            }
            const reached = new Set([sid]);
            let frontier = [sid];
            for (let h = 0; h < hops; h++) {
                const next = [];
                for (const u of frontier) {
                    for (const v of adj.get(u) || []) {
                        if (!reached.has(v)) {
                            reached.add(v);
                            next.push(v);
                        }
                    }
                }
                frontier = next;
            }
            return reached;
        },

        convergeAroundSelection() {
            const id = this.selectedEntity?.id;
            if (id == null) {
                this.toastMsg = '请先单击选中一个节点，再点「一键收敛」';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 3000);
                return;
            }
            this.pushUndoSnapshot();
            const keep = this.bfsWithinHops(String(id), 2);
            this.entities = (this.entities || []).filter((e) => keep.has(String(e.id)));
            this.edges = (this.edges || []).filter(
                (e) => keep.has(String(e.source)) && keep.has(String(e.target))
            );
            this.relayoutCurrent(String(id));
            this.toastMsg = '已收敛为当前焦点 2 跳子图，可点「撤销」恢复';
            this.showToast = true;
            setTimeout(() => {
                this.showToast = false;
            }, 2800);
            this.$nextTick(() => this.renderGraph());
        },

        focusCameraOnEntity(ent) {
            if (!ent) return;
            const z = Math.min(2.4, Math.max(1.05, this.zoom || 1));
            this.zoom = z;
            const cx = this.canvasW / 2;
            const cy = this.canvasH / 2;
            this.panX = cx - z * this.svgNum(ent.x);
            this.panY = cy - z * this.svgNum(ent.y);
            this.$nextTick(() => this.renderGraph());
        },

        jumpToSearchHit(ent) {
            if (!ent) return;
            const hit = (this.entities || []).find((e) => String(e.id) === String(ent.id));
            if (!hit) {
                this.toastMsg = '当前子图中无该节点，请先扩展或换关键词';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 3000);
                return;
            }
            this.searchOpen = false;
            this.searchQuery = '';
            this.selectNode(hit);
            this.focusCameraOnEntity(hit);
        },

        resolvePathEndpoint(raw) {
            const s = (raw || '').trim();
            if (!s) return null;
            const direct = (this.entities || []).find((e) => String(e.id) === s);
            if (direct) return String(direct.id);
            const byLabel = (this.entities || []).find(
                (e) => String(e.label || '') === s || String(e.label || '').includes(s)
            );
            if (byLabel) return String(byLabel.id);
            if (/^[a-zA-Z][\w-]*$/.test(s)) return s;
            return null;
        },

        edgeInPathHighlight(edge) {
            if (this.pathHighlightAllEdges) return true;
            const pr = this.pathResult;
            if (!pr || !pr.found || !pr.links) return false;
            const a = String(edge.source);
            const b = String(edge.target);
            return pr.links.some(
                (l) =>
                    (String(l.source) === a && String(l.target) === b) ||
                    (String(l.source) === b && String(l.target) === a)
            );
        },

        async computeShortestPath() {
            const fromId = this.resolvePathEndpoint(this.pathFromInput);
            const toId = this.resolvePathEndpoint(this.pathToInput);
            if (!fromId || !toId) {
                this.toastMsg = '请填写有效的起点、终点（节点 id 或名称，需在当前已加载子图中）';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 4000);
                return;
            }
            try {
                const data = await window.graphApi.fetchGraphPath(fromId, toId, this.pathMaxHops);
                this.pathResult = data;
                if (!data.found) {
                    this.toastMsg = data.message || '未找到路径';
                    this.showToast = true;
                    setTimeout(() => {
                        this.showToast = false;
                    }, 4000);
                    return;
                }
                this._savedGraphCenter = this.centerNodeId || 'f1';
                this.pushUndoSnapshot();
                this.displayPathSubgraph(data);
                if (window.hotpotPlaySpecStore) {
                    window.hotpotPlaySpecStore.recordPath(fromId, toId);
                }
                this.toastMsg = `已找到最短路径（${(data.nodes || []).length} 个节点）`;
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 2500);
            } catch (err) {
                this.toastMsg = err.message || '路径计算失败';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 4000);
            }
        },

        displayPathSubgraph(dto) {
            const rawNodes = dto.nodes || [];
            const rawLinks = dto.links || [];
            const nodes = rawNodes.map((n) => ({
                id: n.id,
                label: n.label || String(n.id),
                labels: n.labels && n.labels.length ? n.labels : ['Food'],
                desc: n.description || '',
                popularity: 0
            }));
            const links = rawLinks.map((r) => ({
                source: String(r.source),
                target: String(r.target),
                type: r.type || 'RELATED',
                weight: null
            }));
            const center = nodes[0] ? nodes[0].id : rawNodes[0]?.id;
            const { entities, edges } = window.graphApi.layoutSubgraph(
                nodes,
                links,
                this.canvasW,
                this.canvasH,
                center
            );
            this.entities = entities;
            this.edges = edges;
            this.centerNodeId = center;
            this.pathViewActive = true;
            this.pathHighlightAllEdges = true;
            this.resetGraphViewTransform();
            const first = this.entities[0];
            if (first) this.selectNode(first);
            this.$nextTick(() => this.renderGraph());
        },

        async restoreFullGraphAfterPath() {
            this.pathViewActive = false;
            this.pathHighlightAllEdges = false;
            this.pathResult = null;
            const c = this._savedGraphCenter || 'f1';
            await this.loadGraph(c, this.subgraphDepth);
        },

        async applySubgraphDepth() {
            if (this.pathViewActive) {
                await this.restoreFullGraphAfterPath();
                return;
            }
            const c = this.centerNodeId || 'f1';
            this.pushUndoSnapshot();
            await this.loadGraph(c, this.subgraphDepth);
        },

        setLabelPolicy(p) {
            this.labelPolicy = p;
            this.$nextTick(() => this.renderGraph());
        },

        setPathSourceFromSelection() {
            if (!this.selectedEntity) return;
            this.pathFromInput = this.selectedEntity.label || String(this.selectedEntity.id);
        },

        setPathTargetFromSelection() {
            if (!this.selectedEntity) return;
            this.pathToInput = this.selectedEntity.label || String(this.selectedEntity.id);
        },

        openEncyclopediaStub() {
            const q = encodeURIComponent(this.selectedEntity?.label || '成都火锅');
            window.open(`https://www.baidu.com/s?wd=${q}`, '_blank', 'noopener,noreferrer');
        },

        async mergeNeighborsFromExpand(nodeId, limit) {
            const data = await window.graphApi.fetchGraphExpand(nodeId, limit);
            const byId = new Map((this.entities || []).map((e) => [String(e.id), e]));
            const center = byId.get(String(nodeId));
            if (!center) return { added: 0, total: data.neighborsTotal ?? 0 };
            const nbs = data.neighbors || [];
            let added = 0;
            nbs.forEach((nb, i) => {
                const nid = String(nb.id);
                if (byId.has(nid)) return;
                const primary = nb.type || 'Food';
                const entityType = window.graphApi.graphLabelToEntityType(primary);
                const angle = (2 * Math.PI * i) / Math.max(nbs.length, 1);
                const dist = 72 + (i % 6) * 28;
                const ent = {
                    id: nid,
                    label: nb.label || nid,
                    type: entityType,
                    labels: [primary],
                    desc: '',
                    popularity: 0,
                    x: this.svgNum(center.x) + dist * Math.cos(angle),
                    y: this.svgNum(center.y) + dist * Math.sin(angle),
                    color: window.graphApi.graphTypeColor(entityType),
                    importance: 0.55
                };
                byId.set(nid, ent);
                this.entities.push(ent);
                this.edges.push({
                    source: String(nodeId),
                    target: nid,
                    relType: nb.relationType || 'RELATED',
                    weight: nb.weight,
                    x1: 0,
                    y1: 0,
                    x2: 0,
                    y2: 0
                });
                added++;
            });
            this.syncEdgeGeometry();
            return { added, total: data.neighborsTotal ?? 0 };
        },

        svgNum(v) {
            const n = Number(v);
            return Number.isFinite(n) ? n : 0;
        },

        async init() {
            this.resizeHandler = () => {
                this.measureCanvas();
                this.renderGraph();
            };
            window.addEventListener('resize', this.resizeHandler);
            await this.loadGraph('f1');
        },

        measureCanvas() {
            const el = this.$refs?.graphSvg;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            if (rect.width > 80 && rect.height > 80) {
                this.canvasW = rect.width;
                this.canvasH = rect.height;
                return;
            }
            this.canvasW = Math.max(640, this.canvasW || 900);
            this.canvasH = Math.max(480, this.canvasH || 640);
        },

        clearGraph() {
            const edgeLayer = this.$refs?.edgeLayer;
            const nodeLayer = this.$refs?.nodeLayer;
            if (edgeLayer) edgeLayer.replaceChildren();
            if (nodeLayer) nodeLayer.replaceChildren();
        },

        graphWorldTransform() {
            const tx = this.svgNum(this.panX);
            const ty = this.svgNum(this.panY);
            const z = Math.min(4, Math.max(0.25, this.svgNum(this.zoom) || 1));
            return `translate(${tx},${ty}) scale(${z})`;
        },

        resetGraphViewTransform() {
            this.panX = 0;
            this.panY = 0;
            this.zoom = 1;
        },

        zoomBy(factor) {
            const f = Number(factor) || 1;
            const z = Math.min(2.8, Math.max(0.35, (this.zoom || 1) * f));
            this.zoom = z;
        },

        onGraphWheel(e) {
            const dy = e.deltaY || 0;
            const step = dy > 0 ? 0.92 : 1.08;
            this.zoom = Math.min(2.8, Math.max(0.35, (this.zoom || 1) * step));
        },

        worldFromClient(clientX, clientY) {
            const svg = this.$refs?.graphSvg;
            if (!svg || !svg.createSVGPoint) {
                return { x: 0, y: 0 };
            }
            const pt = svg.createSVGPoint();
            pt.x = clientX;
            pt.y = clientY;
            const ctm = svg.getScreenCTM();
            if (!ctm) return { x: 0, y: 0 };
            const p = pt.matrixTransform(ctm.inverse());
            const z = Math.max(0.001, this.zoom || 1);
            return {
                x: (p.x - this.panX) / z,
                y: (p.y - this.panY) / z
            };
        },

        syncEdgeGeometry() {
            const byId = new Map((this.entities || []).map((en) => [String(en.id), en]));
            (this.edges || []).forEach((edge) => {
                const s = byId.get(String(edge.source));
                const t = byId.get(String(edge.target));
                if (!s || !t) return;
                edge.x1 = this.svgNum(s.x);
                edge.y1 = this.svgNum(s.y);
                edge.x2 = this.svgNum(t.x);
                edge.y2 = this.svgNum(t.y);
            });
        },

        onCanvasPanStart(e) {
            if (this._draggingEntity) return;
            e.preventDefault();
            this._panning = true;
            this.graphPanning = true;
            this._panLastClient = { x: e.clientX, y: e.clientY };
        },

        onGraphWinMove(e) {
            const svg = this.$refs?.graphSvg;
            if (!svg) return;

            if (this._draggingEntity && this._dragGrab) {
                const w = this.worldFromClient(e.clientX, e.clientY);
                const nx = w.x - this._dragGrab.dx;
                const ny = w.y - this._dragGrab.dy;
                if (this._dragStartPos) {
                    const d = Math.hypot(nx - this._dragStartPos.x, ny - this._dragStartPos.y);
                    if (d > 4) this._dragMoved = true;
                }
                this._draggingEntity.x = nx;
                this._draggingEntity.y = ny;
                this.syncEdgeGeometry();
                this.renderGraph();
                return;
            }

            if (!this._panning || !this._panLastClient) return;
            const rect = svg.getBoundingClientRect();
            const sx = this.canvasW / Math.max(1, rect.width);
            const sy = this.canvasH / Math.max(1, rect.height);
            const z = Math.max(0.001, this.zoom || 1);
            const dx = (e.clientX - this._panLastClient.x) * sx / z;
            const dy = (e.clientY - this._panLastClient.y) * sy / z;
            this.panX += dx;
            this.panY += dy;
            this._panLastClient = { x: e.clientX, y: e.clientY };
        },

        onGraphWinUp() {
            if (this._draggingEntity && this._dragMoved) {
                this._suppressClickUntil = Date.now() + 500;
            }
            this._panning = false;
            this.graphPanning = false;
            this._panLastClient = null;
            this._draggingEntity = null;
            this._dragGrab = null;
            this._dragStartPos = null;
            this._dragMoved = false;
        },

        startNodeDrag(entity, e) {
            e.stopPropagation();
            e.preventDefault();
            this._dragMoved = false;
            const w = this.worldFromClient(e.clientX, e.clientY);
            this._draggingEntity = entity;
            this._dragGrab = {
                dx: w.x - this.svgNum(entity.x),
                dy: w.y - this.svgNum(entity.y)
            };
            this._dragStartPos = { x: this.svgNum(entity.x), y: this.svgNum(entity.y) };
        },

        renderGraph() {
            const edgeLayer = this.$refs?.edgeLayer;
            const nodeLayer = this.$refs?.nodeLayer;
            if (!edgeLayer || !nodeLayer) return;

            this.syncEdgeGeometry();

            edgeLayer.replaceChildren();
            nodeLayer.replaceChildren();

            const edgesDraw = this.filteredEdges();
            const entitiesDraw = this.filteredEntities();
            const nNodesAll = (this.entities || []).length;
            const dense = nNodesAll > 50;
            const neigh = this.neighborIdSet();

            edgesDraw.forEach((edge) => {
                const line = document.createElementNS(this.svgNs, 'line');
                line.setAttribute('x1', String(this.svgNum(edge.x1)));
                line.setAttribute('y1', String(this.svgNum(edge.y1)));
                line.setAttribute('x2', String(this.svgNum(edge.x2)));
                line.setAttribute('y2', String(this.svgNum(edge.y2)));
                const hl = this.edgeInPathHighlight(edge);
                line.setAttribute(
                    'stroke',
                    hl ? 'rgba(212,162,77,0.95)' : 'rgba(212,162,77,0.32)'
                );
                line.setAttribute('stroke-width', hl ? '3' : '1.5');
                edgeLayer.appendChild(line);
            });

            entitiesDraw.forEach((entity) => {
                const group = document.createElementNS(this.svgNs, 'g');
                group.setAttribute('class', 'cursor-grab group');
                group.style.touchAction = 'none';

                const clearSelectTimer = () => {
                    if (this._selectClickTimer) {
                        clearTimeout(this._selectClickTimer);
                        this._selectClickTimer = null;
                    }
                };

                group.addEventListener('click', (ev) => {
                    if (ev.defaultPrevented) return;
                    if (Date.now() < this._suppressClickUntil) return;
                    clearSelectTimer();
                    this._selectClickTimer = setTimeout(() => {
                        this._selectClickTimer = null;
                        this.selectNode(entity);
                    }, 280);
                });

                group.addEventListener('dblclick', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    clearSelectTimer();
                    this.expandFromNodeId(entity.id);
                });

                group.addEventListener('contextmenu', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    clearSelectTimer();
                    this.expandFromNodeId(entity.id);
                });

                group.addEventListener('mousedown', (ev) => {
                    if (ev.button === 0) {
                        this.startNodeDrag(entity, ev);
                    }
                });

                const isActive = String(this.selectedEntity?.id) === String(entity.id);
                const x = this.svgNum(entity.x);
                const y = this.svgNum(entity.y);
                const labelText = entity.label || '';
                group.setAttribute('title', labelText);

                const circle = document.createElementNS(this.svgNs, 'circle');
                circle.setAttribute('cx', String(x));
                circle.setAttribute('cy', String(y));
                circle.setAttribute('r', '24');
                circle.setAttribute('fill', entity.color || '#888888');
                circle.setAttribute('class', `transition-all${isActive ? ' node-active' : ''}`);
                group.appendChild(circle);

                const isCenter =
                    this.centerNodeId != null && String(entity.id) === String(this.centerNodeId);
                let showLabel = isActive || isCenter;
                const pol = this.labelPolicy || 'focus';
                if (pol === 'all') {
                    showLabel = showLabel || !this.noiseReduction;
                } else if (pol === 'near') {
                    showLabel = showLabel || neigh.has(String(entity.id));
                } else {
                    if (!dense) {
                        showLabel =
                            showLabel || !this.noiseReduction || Number(entity.importance) > 0.9;
                    } else {
                        showLabel =
                            showLabel ||
                            (!this.noiseReduction && Number(entity.importance) > 0.93);
                    }
                }
                if (showLabel) {
                    const text = document.createElementNS(this.svgNs, 'text');
                    text.setAttribute('x', String(x));
                    text.setAttribute('y', String(y + 45));
                    text.setAttribute('text-anchor', 'middle');
                    text.setAttribute('class', 'text-xs font-bold pointer-events-none fill-white');
                    text.textContent = labelText;
                    group.appendChild(text);
                }

                const hoverCircle = document.createElementNS(this.svgNs, 'circle');
                hoverCircle.setAttribute('cx', String(x));
                hoverCircle.setAttribute('cy', String(y));
                hoverCircle.setAttribute('r', '28');
                hoverCircle.setAttribute('fill', 'transparent');
                hoverCircle.setAttribute('class', 'stroke-white/20 stroke-[2] opacity-0 group-hover:opacity-100 transition-opacity');
                group.appendChild(hoverCircle);

                nodeLayer.appendChild(group);
            });
        },

        /** @param depth 子图深度 1–3；省略时使用侧栏「加载复杂度」subgraphDepth */
        async loadGraph(centerId, depth) {
            this.loading = true;
            this.loadError = null;
            try {
                this.measureCanvas();
                const hop =
                    depth === undefined || depth === null ? this.subgraphDepth : Number(depth);
                const data = await window.graphApi.fetchGraphSubgraph(centerId, hop);
                const nodes = data.nodes || [];
                if (nodes.length === 0) {
                    this.entities = [];
                    this.edges = [];
                    this.loadError = '数据库中未找到该中心节点，请先执行 DATABASE/init_neo4j.cypher 导入数据。';
                    this.$nextTick(() => this.clearGraph());
                    return;
                }

                const { entities, edges } = window.graphApi.layoutSubgraph(
                    nodes,
                    data.links || [],
                    this.canvasW,
                    this.canvasH,
                    centerId
                );

                this.entities = entities;
                this.edges = edges;
                this.centerNodeId = centerId;
                this.pathViewActive = false;
                this.pathHighlightAllEdges = false;
                this.pathResult = null;
                this.lastExpandNodeId = null;
                this.resetGraphViewTransform();

                window.graphStore.initSeedNodes(
                    entities.map((e) => ({
                        id: e.id,
                        label: e.label,
                        type: e.type,
                        desc: e.desc,
                        popularity: e.popularity
                    })),
                    edges.map((e) => ({
                        source: e.source,
                        target: e.target,
                        type: e.relType,
                        weight: e.weight
                    }))
                );

                this.$nextTick(() => this.renderGraph());
            } catch (e) {
                this.loadError = e.message || String(e);
                this.entities = [];
                this.edges = [];
                this.$nextTick(() => this.clearGraph());
            } finally {
                this.loading = false;
            }
        },

        selectNode(node) {
            this.selectedEntity = node;
            this.showDetail = true;
            if (window.hotpotPlaySpecStore && node?.id != null) {
                window.hotpotPlaySpecStore.recordGraphNodeVisit(node.id, node.label || '');
            }
            this.$nextTick(() => this.renderGraph());
        },

        async expandFromNodeId(nodeId) {
            if (nodeId == null || nodeId === '') return;
            if (this.pathViewActive) {
                await this.restoreFullGraphAfterPath();
            }
            try {
                const probe = await window.graphApi.fetchGraphExpand(nodeId, 15);
                const total = probe.neighborsTotal ?? 0;
                this.lastExpandNodeId = String(nodeId);
                if (total <= 15) {
                    this.pushUndoSnapshot();
                    await this.loadGraph(String(nodeId), this.subgraphDepth);
                    const hit = this.entities.find((e) => String(e.id) === String(nodeId));
                    if (hit) this.selectNode(hit);
                    this.showViewAll = false;
                    return;
                }
                this.pushUndoSnapshot();
                await this.mergeNeighborsFromExpand(nodeId, 15);
                this.toastMsg =
                    probe.recommendationHint ||
                    `该节点关联 ${total} 条，已合并展示其中 15 条；点「查看全部」可继续加载（上限 400）。`;
                this.showToast = true;
                this.showViewAll = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 5200);
                const hit = this.entities.find((e) => String(e.id) === String(nodeId));
                if (hit) this.selectNode(hit);
                this.$nextTick(() => this.renderGraph());
            } catch (e) {
                this.toastMsg = e.message || '扩展失败';
                this.showToast = true;
                setTimeout(() => {
                    this.showToast = false;
                }, 4000);
            }
        },

        async expand1Hop() {
            const id = this.selectedEntity?.id;
            await this.expandFromNodeId(id);
        },

        async viewAll() {
            this.showViewAll = false;
            this.noiseReduction = true;
            if (this.lastExpandNodeId) {
                try {
                    await this.mergeNeighborsFromExpand(this.lastExpandNodeId, 400);
                    this.toastMsg =
                        '已尽量合并剩余一阶邻居（单次上限 400），并启用降噪标签策略。';
                } catch (e) {
                    this.toastMsg = e.message || '加载剩余邻居失败';
                }
            } else {
                this.toastMsg = '已切换为降噪视图，仅突出当前节点与高重要度节点标签。';
            }
            this.showToast = true;
            setTimeout(() => {
                this.showToast = false;
            }, 3200);
            this.$nextTick(() => this.renderGraph());
        },

        async startStory(storyName) {
            this.isGuided = true;
            this.guidedStory = storyName;

            let center = 'f1';
            if (storyName.includes('雅安')) center = 'l3';
            if (storyName.includes('非遗') || storyName.includes('传承')) center = 't1';

            await this.loadGraph(center, this.subgraphDepth);
            const first = this.entities.find((e) => String(e.id) === String(center)) || this.entities[0];
            if (first) {
                this.selectedEntity = first;
                this.showDetail = true;
                this.$nextTick(() => this.renderGraph());
            }
        },

        async resetView() {
            this.isGuided = false;
            this.showDetail = false;
            this.selectedEntity = null;
            this.noiseReduction = false;
            this.lastExpandNodeId = null;
            this.pathViewActive = false;
            this.pathHighlightAllEdges = false;
            this.pathResult = null;
            this.searchQuery = '';
            this.searchOpen = false;
            this.resetGraphViewTransform();
            await this.loadGraph('f1', this.subgraphDepth);
        },

        async clearWorkspace() {
            this.pushUndoSnapshot();
            await this.resetView();
        },

        relationsFor(entity) {
            if (!entity || !this.edges?.length) return [];
            const eid = String(entity.id);
            return this.edges
                .filter((e) => String(e.source) === eid || String(e.target) === eid)
                .map((e, i) => {
                    const otherId = String(e.source) === eid ? e.target : e.source;
                    const other = this.entities.find((x) => String(x.id) === String(otherId));
                    return {
                        key: `${e.source}-${e.target}-${e.relType}-${i}`,
                        other,
                        relType: e.relType,
                        weight: e.weight
                    };
                });
        },

        async navigateToNeighbor(other) {
            if (!other || other.id == null) return;
            this.pushUndoSnapshot();
            await this.loadGraph(other.id, this.subgraphDepth);
            const hit = this.entities.find((e) => String(e.id) === String(other.id));
            if (hit) this.selectNode(hit);
        },

        onFilterChanged() {
            this.$nextTick(() => this.renderGraph());
        }
    }));
});
