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
public class GraphPathDTO {
    private boolean found;
    private String fromId;
    private String toId;
    private List<Map<String, Object>> nodes;
    private List<Map<String, Object>> links;
    private String message;
}
