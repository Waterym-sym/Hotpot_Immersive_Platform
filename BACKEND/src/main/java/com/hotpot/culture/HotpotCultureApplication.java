package com.hotpot.culture;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.data.neo4j.repository.config.EnableNeo4jRepositories;

@SpringBootApplication
@EnableJpaRepositories(basePackages = "com.hotpot.culture.repository.jpa")
@EnableNeo4jRepositories(basePackages = "com.hotpot.culture.repository.neo4j")
public class HotpotCultureApplication {

    public static void main(String[] args) {
        SpringApplication.run(HotpotCultureApplication.class, args);
    }
}
