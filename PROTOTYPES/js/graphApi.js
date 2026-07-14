/**
 * 知识图谱 REST API（与 BACKEND context-path /api/v1 一致）
 * 页面若以 http(s) 且与后端同机同端口打开，可用同源地址；否则默认 localhost:8080
 */
function graphResolveApiBase() {
    if (typeof window === 'undefined' || !window.location) {
        return 'http://127.0.0.1:8080/api/v1';
    }
    const { protocol, hostname, port } = window.location;
    if (protocol === 'file:') {
        return 'http://127.0.0.1:8080/api/v1';
    }
    const local = hostname === 'localhost' || hostname === '127.0.0.1';
    if (local && port === '8080') {
        return `${window.location.origin}/api/v1`;
    }
    const h = local ? hostname : '127.0.0.1';
    return `http://${h}:8080/api/v1`;
}
const GRAPH_API_BASE = graphResolveApiBase();

function graphPrimaryLabel(labels) {
    if (!labels) return 'Node';
    const arr = Array.isArray(labels) ? labels : Array.from(labels);
    return arr[0] || 'Node';
}

function graphLabelToEntityType(primary) {
    const p = String(primary);
    const map = {
        Food: 'FOOD',
        Location: 'LOCATION',
        Restaurant: 'RESTAURANT',
        Technique: 'TECHNIQUE',
        Figure: 'FIGURE'
    };
    return map[p] || p.toUpperCase();
}

/** 画布实体 type（FOOD…）→ Neo4j 主标签，供 layoutSubgraph 复用 */
function primaryLabelFromEntityType(entityType) {
    const m = {
        FOOD: 'Food',
        LOCATION: 'Location',
        RESTAURANT: 'Restaurant',
        TECHNIQUE: 'Technique',
        FIGURE: 'Figure'
    };
    return m[String(entityType || '').toUpperCase()] || 'Food';
}

function graphTypeColor(entityType) {
    const c = {
        FOOD: '#BC2424',
        LOCATION: '#4CAF50',
        RESTAURANT: '#2196F3',
        TECHNIQUE: '#FF9800',
        FIGURE: '#9C27B0'
    };
    return c[entityType] || '#888888';
}

async function fetchGraphSubgraph(centerId, depth = 3) {
    const base = graphResolveApiBase();
    const d = Number(depth);
    const hop = Number.isFinite(d) ? Math.min(3, Math.max(1, Math.floor(d))) : 3;
    const res = await fetch(
        `${base}/graph/subgraph?centerId=${encodeURIComponent(centerId)}&depth=${hop}`
    );
    const text = await res.text();
    let json;
    try {
        json = text ? JSON.parse(text) : null;
    } catch (e) {
        throw new Error('图谱接口返回非 JSON');
    }
    if (!json || json.code !== 200) {
        throw new Error(json?.message || `图谱请求失败 (${res.status})`);
    }
    return json.data;
}

async function fetchGraphPath(fromId, toId, maxHops = 8) {
    const base = graphResolveApiBase();
    const mh = Number(maxHops);
    const hop = Number.isFinite(mh) ? Math.min(12, Math.max(1, Math.floor(mh))) : 8;
    const res = await fetch(
        `${base}/graph/path?from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(toId)}&maxHops=${hop}`
    );
    const text = await res.text();
    let json;
    try {
        json = text ? JSON.parse(text) : null;
    } catch (e) {
        throw new Error('路径接口返回非 JSON');
    }
    if (!json || json.code !== 200) {
        throw new Error(json?.message || `路径请求失败 (${res.status})`);
    }
    return json.data;
}

async function fetchGraphExpand(nodeId, limit = 50) {
    const base = graphResolveApiBase();
    const res = await fetch(
        `${base}/graph/expand/${encodeURIComponent(nodeId)}?limit=${limit}&offset=0&sort=score`
    );
    const text = await res.text();
    let json;
    try {
        json = text ? JSON.parse(text) : null;
    } catch (e) {
        throw new Error('扩展接口返回非 JSON');
    }
    if (!json || json.code !== 200) {
        throw new Error(json?.message || `扩展请求失败 (${res.status})`);
    }
    return json.data;
}

/**
 * 黄金角螺旋（Vogel / phyllotaxis）：外围节点沿椭圆盘均匀散开，避免单圆环「挤成一圈」。
 * @param centerId 作为几何中心的节点 id（与请求参数一致）
 */
function layoutSubgraph(nodes, links, width, height, centerId) {
    const sid = (v) => (v == null ? '' : String(v));
    const W = Math.max(480, Number(width) || 900);
    const H = Math.max(360, Number(height) || 640);
    const cx = W / 2;
    const cy = H / 2;
    /** 外围点最大半轴：尽量占满画布，与中心留出空隙 */
    const maxRx = W * 0.44;
    const maxRy = H * 0.44;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const cid = centerId != null ? sid(centerId) : (nodes[0] ? sid(nodes[0].id) : '');

    let centerIdx = nodes.findIndex((n) => sid(n.id) === cid);
    if (centerIdx < 0) centerIdx = 0;
    const ordered = [...nodes];
    const [centerNode] = ordered.splice(centerIdx, 1);
    const ring = ordered;

    const byId = new Map();
    const pushNode = (n, x, y) => {
        const primary = graphPrimaryLabel(n.labels);
        const entityType = graphLabelToEntityType(primary);
        const pop = Number(n.popularity) || 0;
        const maxPop = Math.max(...nodes.map((p) => Number(p.popularity) || 0), 1);
        const importance = Math.min(1, 0.5 + (pop / maxPop) * 0.5);
        const rx = Number.isFinite(x) ? x : cx;
        const ry = Number.isFinite(y) ? y : cy;
        byId.set(sid(n.id), {
            id: sid(n.id),
            label: n.label || '',
            type: entityType,
            labels: n.labels,
            desc: n.desc || '',
            popularity: pop,
            x: rx,
            y: ry,
            color: graphTypeColor(entityType),
            importance
        });
    };

    if (centerNode) {
        pushNode(centerNode, cx, cy);
    }
    const n = Math.max(ring.length, 1);
    ring.forEach((node, idx) => {
        const k = idx + 1;
        const rho = Math.sqrt(k / n);
        const theta = k * goldenAngle;
        const x = cx + maxRx * rho * Math.cos(theta);
        const y = cy + maxRy * rho * Math.sin(theta);
        pushNode(node, x, y);
    });

    const edgeList = (links || []).map((e) => {
        const s = byId.get(sid(e.source));
        const t = byId.get(sid(e.target));
        if (!s || !t) return null;
        return {
            source: sid(e.source),
            target: sid(e.target),
            relType: e.type || 'REL',
            weight: e.weight,
            x1: Number.isFinite(s.x) ? s.x : 0,
            y1: Number.isFinite(s.y) ? s.y : 0,
            x2: Number.isFinite(t.x) ? t.x : 0,
            y2: Number.isFinite(t.y) ? t.y : 0
        };
    }).filter(Boolean);

    return { entities: Array.from(byId.values()), edges: edgeList, centerId };
}

window.graphApi = {
    graphResolveApiBase,
    GRAPH_API_BASE,
    graphPrimaryLabel,
    graphLabelToEntityType,
    primaryLabelFromEntityType,
    graphTypeColor,
    fetchGraphSubgraph,
    fetchGraphPath,
    fetchGraphExpand,
    layoutSubgraph
};
