package com.hotpot.culture.entity.neo4j;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;

@Node("Location")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationNode {
    @Id
    private Long id;
    private String label;
    private Double geoLat;
    private Double geoLng;
    private String level;
    private String desc;
    private Integer popularity;
}
