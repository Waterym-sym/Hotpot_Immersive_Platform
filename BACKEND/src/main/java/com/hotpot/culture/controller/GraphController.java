package com.hotpot.culture.controller;

import com.hotpot.culture.dto.ApiResponse;
import com.hotpot.culture.dto.GraphExpandDTO;
import com.hotpot.culture.dto.GraphPathDTO;
import com.hotpot.culture.dto.GraphSubgraphDTO;
import com.hotpot.culture.service.GraphService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/graph")
@RequiredArgsConstructor
public class GraphController {

    private final GraphService graphService;

    /**
     * 初始画布：以某节点为中心的子图。depth 默认 3（可达三跳内节点及诱导子图边），首屏可见节点更多；可传 depth=1 恢复仅一跳。
     */
    @GetMapping("/subgraph")
    public ApiResponse<GraphSubgraphDTO> subgraph(
            @RequestParam(defaultValue = "f1") String centerId,
            @RequestParam(defaultValue = "3") int depth) {
        return ApiResponse.success(graphService.getSubgraph(centerId, depth));
    }

    @GetMapping("/expand/{id}")
    public ApiResponse<GraphExpandDTO> expand(
            @PathVariable String id,
            @RequestParam(defaultValue = "15") Integer limit,
            @RequestParam(defaultValue = "0") Integer offset,
            @RequestParam(defaultValue = "score") String sort) {
        
        return ApiResponse.success(graphService.expandNode(id, limit, offset, sort));
    }

    @GetMapping("/path")
    public ApiResponse<GraphPathDTO> shortestPath(
            @RequestParam String from,
            @RequestParam String to,
            @RequestParam(defaultValue = "8") Integer maxHops) {
        return ApiResponse.success(graphService.shortestPath(from, to, maxHops));
    }
}
