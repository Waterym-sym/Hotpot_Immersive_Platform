package com.hotpot.culture.controller;

import com.hotpot.culture.dto.ApiResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/system")
public class SystemController {

    @Value("${map.amap.enabled:true}")
    private boolean amapEnabled;

    @Value("${map.amap.js-api-key:}")
    private String amapJsApiKey;

    @Value("${map.amap.js-api-url:https://webapi.amap.com/maps}")
    private String amapJsApiUrl;

    @Value("${map.amap.js-api-version:2.0}")
    private String amapJsApiVersion;

    @Value("${map.amap.security-js-code:}")
    private String amapSecurityJsCode;

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> healthCheck() {
        Map<String, Object> status = new HashMap<>();
        status.put("status", "UP");
        status.put("timestamp", LocalDateTime.now());
        status.put("project", "Chengdu Hotpot Culture Digital Display and Experience Platform");
        
        return ApiResponse.success(status);
    }

    @GetMapping("/map-config")
    public ApiResponse<Map<String, Object>> mapConfig() {
        Map<String, Object> config = new HashMap<>();
        config.put("enabled", amapEnabled);
        config.put("provider", "amap");
        config.put("jsApiKey", amapJsApiKey);
        config.put("jsApiUrl", amapJsApiUrl);
        config.put("jsApiVersion", amapJsApiVersion);
        config.put("securityJsCode", amapSecurityJsCode);

        return ApiResponse.success(config);
    }
}
