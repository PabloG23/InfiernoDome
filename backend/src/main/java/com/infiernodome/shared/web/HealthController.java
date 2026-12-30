package com.infiernodome.shared.web;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class HealthController {

    @GetMapping("/ping")
    public ResponseEntity<Map<String, Object>> ping() {
        return ResponseEntity.ok(Map.of(
            "service", "infierno-dome-backend",
            "status", "UP",
            "modules", new String[]{"auth", "classes", "academy", "billing", "media"},
            "timestamp", Instant.now().toString()
        ));
    }
}
