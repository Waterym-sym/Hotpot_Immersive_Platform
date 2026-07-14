package com.hotpot.culture.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GraphExpandDTO {
    /** 与 Neo4j 节点属性 id 一致，可为数字或字符串（如 f1） */
    private String nodeId;
    private Integer neighborsTotal;
    private Integer appliedLimit;
    private List<Map<String, Object>> neighbors;
    private String recommendationHint;
}
