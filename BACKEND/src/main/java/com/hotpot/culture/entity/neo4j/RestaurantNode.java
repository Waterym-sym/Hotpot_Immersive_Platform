package com.hotpot.culture.entity.neo4j;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;

import java.util.List;

@Node("Restaurant")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RestaurantNode {
    @Id
    private Long id;
    private String label;
    private String district;
    private String address;
    private Integer popularity;
    private List<String> tags;
}
