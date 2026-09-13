package com.ecopilot.controller;

import com.ecopilot.dto.EnergyConsumptionDto;
import com.ecopilot.dto.SimulationResultDto;
import com.ecopilot.dto.SimulationStatusDto;
import com.ecopilot.entity.SimulationRun;
import com.ecopilot.repository.SimulationRunRepository;
import com.ecopilot.service.EnergyDataService;
import com.ecopilot.service.EnergyPlusService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping
@Tag(name = "Building API", description = "Endpoints for building status, energy simulation, and results")
public class BuildingController {

    @Autowired
    private EnergyPlusService energyPlusService;

    @Autowired
    private EnergyDataService energyDataService;

    @Autowired
    private SimulationRunRepository simulationRunRepository;

    @GetMapping("/")
    @Operation(summary = "Home endpoint")
    public ResponseEntity<Map<String, String>> home() {
        Map<String, String> response = new HashMap<>();
        response.put("message", "EcoPilot AI Backend Running");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/status")
    @Operation(summary = "Get system status")
    public ResponseEntity<SimulationStatusDto> status() {
        return ResponseEntity.ok(SimulationStatusDto.builder().status("running").build());
    }

    @PostMapping("/simulate")
    @Operation(summary = "Execute EnergyPlus simulation")
    public ResponseEntity<Map<String, Object>> simulate() {
        log.info("Received request to run EnergyPlus simulation");
        boolean success = energyPlusService.runSimulation();

        Map<String, Object> response = new HashMap<>();
        response.put("success", success);
        response.put("message", success ? "Simulation completed" : "Simulation failed");

        try {
            SimulationResultDto results = energyDataService.getSimulationResults();
            SimulationRun run = SimulationRun.builder()
                    .timestamp(LocalDateTime.now())
                    .status(success ? "SUCCESS" : "FAILED")
                    .avgIndoorTemp(results.getIndoorTemperature())
                    .totalEnergyKwh(results.getTotalEnergy())
                    .comfortStatus(results.getComfortStatus())
                    .peakZone(results.getPeakZone())
                    .build();
            simulationRunRepository.save(run);
            log.info("Saved simulation run record to database with ID: {}", run.getId());
        } catch (Exception e) {
            log.error("Failed to persist simulation run: {}", e.getMessage(), e);
        }

        return ResponseEntity.ok(response);
    }

    @GetMapping("/results")
    @Operation(summary = "Get simulation result metrics and time-series trend data")
    public ResponseEntity<SimulationResultDto> getResults() {
        SimulationResultDto results = energyDataService.getSimulationResults();
        return ResponseEntity.ok(results);
    }

    @GetMapping("/energy-consumption")
    @Operation(summary = "Get 24-hour baseline vs AI energy consumption data")
    public ResponseEntity<List<EnergyConsumptionDto>> getEnergyConsumption() {
        List<EnergyConsumptionDto> list = energyDataService.getEnergyConsumption();
        return ResponseEntity.ok(list);
    }
}
