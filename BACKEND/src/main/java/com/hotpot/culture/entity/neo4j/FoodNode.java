package com.hotpot.culture.entity.neo4j;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.schema.Property;
import org.springframework.data.neo4j.core.schema.Relationship;

import java.util.List;

@Node("Food")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FoodNode {

    @Id
    private Long id;

    @Property("label")
    private String label;

    private List<String> aliases;

    private String desc;

    private String imageUrl;

    private Integer popularity;

    private List<String> tags;

    // Relationships can be added later
    // @Relationship(type = "PRODUCED_IN", direction = Relationship.Direction.OUTGOING)
    // private List<LocationNode> origins;
}
