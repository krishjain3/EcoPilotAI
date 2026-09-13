package com.ecopilot.controller;

import com.ecopilot.dto.OptimizationDecisionDto;
import com.ecopilot.service.OptimizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping
@Tag(name = "Optimization API", description = "Endpoints for AI-driven building optimization")
public class OptimizationController {

    @Autowired
    private OptimizationService optimizationService;

    @PostMapping("/optimize")
    @Operation(summary = "Run building energy optimization decision engine (POST)")
    public ResponseEntity<OptimizationDecisionDto> optimizePost() {
        log.info("Received POST request to run building optimization");
        OptimizationDecisionDto decision = optimizationService.runOptimization();
        return ResponseEntity.ok(decision);
    }

    @GetMapping("/optimize")
    @Operation(summary = "Run building energy optimization decision engine (GET fallback)")
    public ResponseEntity<OptimizationDecisionDto> optimizeGet() {
        log.info("Received GET request to run building optimization");
        OptimizationDecisionDto decision = optimizationService.runOptimization();
        return ResponseEntity.ok(decision);
    }
}
