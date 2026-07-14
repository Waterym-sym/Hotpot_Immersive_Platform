/**
 * 成都火锅文化数字展示与体验平台 - 知识图谱前端状态管理模拟 (graphStore)
 * 用于原型演示与逻辑验证
 */

class GraphStore {
    constructor() {
        this.nodesById = new Map();
        this.edgesByKey = new Map();
        this.operationStack = [];
        this.focusContext = {
            focusId: null,
            focusHistory: []
        };
        this.viewConfig = {
            showLabels: 'all', // all, near, focus
            noiseReduction: false,
            renderMode: 'SVG' // SVG, Canvas
        };
    }

    // 初始化种子节点
    initSeedNodes(nodes, edges) {
        this.nodesById.clear();
        this.edgesByKey.clear();
        this.addElements(nodes, edges, "INIT_SEED");
    }

    // 添加节点与边 (带去重)
    addElements(nodes, edges, operationType = "EXPAND") {
        const newNodes = [];
        const newEdges = [];

        nodes.forEach(node => {
            if (!this.nodesById.has(node.id)) {
                this.nodesById.set(node.id, { ...node, visible: true });
                newNodes.push(node.id);
            }
        });

        edges.forEach(edge => {
            const key = `${edge.source}-${edge.target}-${edge.type}`;
            if (!this.edgesByKey.has(key)) {
                this.edgesByKey.set(key, { ...edge, visible: true });
                newEdges.push(key);
            }
        });

        // 记录操作栈以便撤销
        this.operationStack.push({
            type: operationType,
            nodes: newNodes,
            edges: newEdges,
            timestamp: Date.now()
        });
    }

    // 撤销上一步操作
    undo() {
        if (this.operationStack.length === 0) return;
        
        const lastOp = this.operationStack.pop();
        if (lastOp.type === "INIT_SEED") {
            this.nodesById.clear();
            this.edgesByKey.clear();
        } else {
            lastOp.nodes.forEach(id => this.nodesById.delete(id));
            lastOp.edges.forEach(key => this.edgesByKey.delete(key));
        }
    }

    // 设置焦点
    setFocus(nodeId) {
        if (this.focusContext.focusId) {
            this.focusContext.focusHistory.push(this.focusContext.focusId);
            if (this.focusContext.focusHistory.length > 10) {
                this.focusContext.focusHistory.shift();
            }
        }
        this.focusContext.focusId = nodeId;
    }

    // 降噪逻辑
    applyNoiseReduction(threshold = 300) {
        const nodeCount = this.nodesById.size;
        if (nodeCount > threshold) {
            this.viewConfig.noiseReduction = true;
            this.viewConfig.showLabels = 'near';
            console.warn(`节点数已达 ${nodeCount}，已自动启用视觉降噪策略`);
        }
    }

    // 获取当前视图全量数据 (用于 D3 渲染)
    getGraphData() {
        return {
            nodes: Array.from(this.nodesById.values()),
            links: Array.from(this.edgesByKey.values())
        };
    }
}

// 导出全局单例
window.graphStore = new GraphStore();
