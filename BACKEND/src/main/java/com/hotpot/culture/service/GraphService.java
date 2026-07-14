package com.hotpot.culture.service;

import com.hotpot.culture.dto.GraphExpandDTO;
import com.hotpot.culture.dto.GraphPathDTO;
import com.hotpot.culture.dto.GraphSubgraphDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.data.neo4j.core.Neo4jClient;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GraphService {

    private final Neo4jClient neo4jClient;

    /**
     * 以 centerId 为中心的子图。
     * depth=1：仅一跳邻居，边全部画成「中心—邻居」射线（与早期原型一致）。
     * depth≥2：在图上做最短路径长度 ≤depth 的可达集（depth 最大 3），再取诱导子图边，页面可见节点明显增多。
     * 节点 id 支持数字或字符串（与 DATABASE/init_neo4j.cypher 中属性 id 一致）。
     */
    public GraphSubgraphDTO getSubgraph(String centerId, int depth) {
        int d = Math.max(1, Math.min(depth, 3));

        Optional<Map<String, Object>> centerRow = neo4jClient
                .query("""
                        MATCH (n {id: $id})
                        WITH n LIMIT 1
                        RETURN n.id AS id, labels(n) AS labels,
                               coalesce(n.label, n.name, '') AS label,
                               coalesce(n.description, '') AS desc
                        """)
                .bind(centerId).to("id")
                .fetch()
                .one();

        if (centerRow.isEmpty()) {
            return GraphSubgraphDTO.builder()
                    .nodes(List.of())
                    .links(List.of())
                    .build();
        }

        Map<String, Object> centerNode = mapNodeRow(centerRow.get()).orElseThrow();
        String centerKey = (String) centerNode.get("id");

        if (d <= 1) {
            return getSubgraphOneHop(centerKey, centerNode);
        }

        String hop = "*0.." + d;
        String nodeQuery = """
                MATCH (c {id: $id})
                WITH c LIMIT 1
                MATCH (c)-[%s]-(n)
                WITH collect(DISTINCT n) AS ns
                UNWIND ns AS node
                RETURN node.id AS id, labels(node) AS labels,
                       coalesce(node.label, node.name, '') AS label,
                       coalesce(node.description, '') AS desc
                """.formatted(hop);

        Collection<Map<String, Object>> nodeRows = neo4jClient
                .query(nodeQuery)
                .bind(centerId).to("id")
                .fetch()
                .all();

        String relQuery = """
                MATCH (c {id: $id})
                WITH c LIMIT 1
                MATCH (c)-[%s]-(n)
                WITH collect(DISTINCT n) AS ns
                UNWIND ns AS a
                MATCH (a)-[r]-(b)
                WHERE b IN ns AND id(a) < id(b)
                RETURN a.id AS source, b.id AS target, type(r) AS relType, null AS weight
                """.formatted(hop);

        Collection<Map<String, Object>> relRows = neo4jClient
                .query(relQuery)
                .bind(centerId).to("id")
                .fetch()
                .all();

        Map<String, Map<String, Object>> nodesById = new LinkedHashMap<>();
        nodesById.put(centerKey, centerNode);
        for (Map<String, Object> row : nodeRows) {
            mapNodeRow(row).ifPresent(n -> nodesById.putIfAbsent((String) n.get("id"), n));
        }

        List<Map<String, Object>> links = new ArrayList<>();
        for (Map<String, Object> row : relRows) {
            if (row.get("source") == null || row.get("target") == null) {
                continue;
            }
            Map<String, Object> link = new LinkedHashMap<>();
            link.put("source", idToString(row.get("source")));
            link.put("target", idToString(row.get("target")));
            link.put("type", Objects.toString(row.get("relType"), "RELATED"));
            link.put("weight", toDoubleOrNull(row.get("weight")));
            links.add(link);
        }

        return GraphSubgraphDTO.builder()
                .nodes(new ArrayList<>(nodesById.values()))
                .links(links)
                .build();
    }

    private GraphSubgraphDTO getSubgraphOneHop(String centerKey, Map<String, Object> centerNode) {
        Collection<Map<String, Object>> rows = neo4jClient
                .query("""
                        MATCH (center {id: $id})
                        WITH center LIMIT 1
                        MATCH (center)-[r]-(m)
                        RETURN m.id AS id, labels(m) AS labels,
                               coalesce(m.label, m.name, '') AS label,
                               coalesce(m.description, '') AS desc,
                               type(r) AS relType,
                               null AS weight
                        """)
                .bind(centerKey).to("id")
                .fetch()
                .all();

        Map<String, Map<String, Object>> nodesById = new LinkedHashMap<>();
        nodesById.put(centerKey, centerNode);

        List<Map<String, Object>> links = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            if (row.get("id") == null) {
                continue;
            }
            Optional<Map<String, Object>> neighborOpt = mapNodeRow(row);
            if (neighborOpt.isEmpty()) {
                continue;
            }
            Map<String, Object> neighbor = neighborOpt.get();
            nodesById.putIfAbsent((String) neighbor.get("id"), neighbor);

            Map<String, Object> link = new LinkedHashMap<>();
            link.put("source", centerKey);
            link.put("target", neighbor.get("id"));
            link.put("type", Objects.toString(row.get("relType"), "RELATED"));
            link.put("weight", toDoubleOrNull(row.get("weight")));
            links.add(link);
        }

        return GraphSubgraphDTO.builder()
                .nodes(new ArrayList<>(nodesById.values()))
                .links(links)
                .build();
    }

    private Optional<Map<String, Object>> mapNodeRow(Map<String, Object> raw) {
        if (raw == null || raw.get("id") == null) {
            return Optional.empty();
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", idToString(raw.get("id")));
        m.put("label", Objects.toString(raw.get("label"), ""));
        m.put("labels", raw.get("labels"));
        m.put("desc", Objects.toString(raw.get("desc"), ""));
        m.put("popularity", toInt(raw.get("popularity")));
        return Optional.of(m);
    }

    private static String idToString(Object v) {
        return v == null ? "" : v.toString();
    }

    private static int toInt(Object v) {
        if (v == null) {
            return 0;
        }
        if (v instanceof Number n) {
            return n.intValue();
        }
        return Integer.parseInt(v.toString());
    }

    private static Double toDoubleOrNull(Object v) {
        if (v == null) {
            return null;
        }
        if (v instanceof Number n) {
            return n.doubleValue();
        }
        try {
            return Double.parseDouble(v.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public GraphExpandDTO expandNode(String nodeId, Integer limit, Integer offset, String sort) {
        String countQuery = """
                MATCH (n {id: $id})
                WITH n LIMIT 1
                MATCH (n)-[r]-(m)
                RETURN count(m) AS total
                """;
        Long total = neo4jClient.query(countQuery)
                .bind(nodeId).to("id")
                .fetchAs(Long.class)
                .one()
                .orElse(0L);

        String expandQuery = """
                MATCH (n {id: $id})
                WITH n LIMIT 1
                MATCH (n)-[r]-(m)
                RETURN m.id AS id, labels(m)[0] AS type, coalesce(m.label, m.name) AS label,
                       type(r) AS relationType, null AS weight
                SKIP $offset LIMIT $limit
                """;

        Collection<Map<String, Object>> neighbors = neo4jClient.query(expandQuery)
                .bind(nodeId).to("id")
                .bind(offset).to("offset")
                .bind(limit).to("limit")
                .fetch()
                .all();

        String hint = total > limit ? "该节点关联较多，建议通过筛选查看特定类型" : null;

        return GraphExpandDTO.builder()
                .nodeId(nodeId)
                .neighborsTotal(total.intValue())
                .appliedLimit(limit)
                .neighbors(neighbors.stream().collect(Collectors.toList()))
                .recommendationHint(hint)
                .build();
    }

    /**
     * 最短路径（前端可直接渲染）：节点 id / label / labels / description，边 source / target / type。
     */
    public GraphPathDTO shortestPath(String fromId, String toId, int maxHops) {
        int max = Math.min(Math.max(maxHops, 1), 12);
        String pathQuery = """
                MATCH (a {id: $fromId})
                WITH a LIMIT 1
                MATCH (b {id: $toId})
                WITH a, b LIMIT 1
                OPTIONAL MATCH p = shortestPath((a)-[*..%d]-(b))
                WITH p
                RETURN
                  p IS NOT NULL AS found,
                  CASE WHEN p IS NULL THEN []
                    ELSE [x IN nodes(p) | {
                      id: x.id,
                      label: coalesce(x.label, x.name, ''),
                      labels: labels(x),
                      description: coalesce(x.description, '')
                    }]
                  END AS nodes,
                  CASE WHEN p IS NULL THEN []
                    ELSE [r IN relationships(p) | {
                      source: startNode(r).id,
                      target: endNode(r).id,
                      type: type(r)
                    }]
                  END AS links
                """.formatted(max);

        Map<String, Object> row = neo4jClient.query(pathQuery)
                .bind(fromId).to("fromId")
                .bind(toId).to("toId")
                .fetch()
                .one()
                .orElse(null);

        if (row == null) {
            return GraphPathDTO.builder()
                    .found(false)
                    .fromId(fromId)
                    .toId(toId)
                    .nodes(List.of())
                    .links(List.of())
                    .message("未找到起点或终点节点")
                    .build();
        }

        boolean found = Boolean.TRUE.equals(row.get("found"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> nodes = (List<Map<String, Object>>) row.getOrDefault("nodes", List.of());
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> links = (List<Map<String, Object>>) row.getOrDefault("links", List.of());

        String msg = found ? null : "两点之间在给定跳数内不存在路径，可尝试换终点或增大 maxHops";
        return GraphPathDTO.builder()
                .found(found)
                .fromId(fromId)
                .toId(toId)
                .nodes(nodes)
                .links(links)
                .message(msg)
                .build();
    }
}
