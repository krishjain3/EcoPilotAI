package com.ecopilot.service;

import com.ecopilot.dto.OptimizationDecisionDto;
import com.ecopilot.entity.OptimizationRecord;
import com.ecopilot.repository.OptimizationRecordRepository;
import com.ecopilot.util.SqliteHelper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class OptimizationService {

    @Autowired
    private EnergyDataService energyDataService;

    @Autowired
    private LlmService llmService;

    @Autowired
    private SqliteHelper sqliteHelper;

    @Autowired
    private IdfModifierService idfModifierService;

    @Autowired
    private OptimizationRecordRepository optimizationRecordRepository;

    private static final Pattern TEMP_PATTERN = Pattern.compile("(\\d+(\\.\\d+)?)");

    public OptimizationDecisionDto runOptimization() {
        log.info("Starting building optimization workflow...");

        // 1. Obtain summary metrics from simulation output
        EnergyDataService.MetricsSummary metrics = energyDataService.getMetricsSummary();

        // 2. Query Qwen2.5 LLM via Ollama
        OptimizationDecisionDto decision = llmService.getOptimizationDecision(metrics);

        // 3. Dynamic HVAC status based on eplusout.sql for current hour
        int currentHour = LocalTime.now().getHour(); // 0 to 23
        int hourOneIndexed = currentHour + 1; // 1 to 24
        String dynamicHvac = sqliteHelper.getHvacStatusForHour(energyDataService.getSqlFile(), hourOneIndexed);
        log.info("Dynamic HVAC status calculated for hour {}: {}", hourOneIndexed, dynamicHvac);

        decision.setHvac(dynamicHvac);

        // 4. Lighting fallback if missing/unknown
        String lighting = decision.getLighting() != null ? decision.getLighting().trim().toLowerCase() : "";
        List<String> invalidLighting = Arrays.asList("", "data unavailable", "unknown", "n/a");

        if (invalidLighting.contains(lighting)) {
            if ("Cooling".equalsIgnoreCase(dynamicHvac)) {
                decision.setLighting("Reduce to 80%");
            } else if ("Heating".equalsIgnoreCase(dynamicHvac)) {
                decision.setLighting("Reduce to 90%");
            } else {
                decision.setLighting("Keep Current");
            }
        }

        // 5. Update building parameters (closed loop schedule update in IDF) if setpoint recommended
        if (decision.getCoolingSetpoint() != null && !decision.getCoolingSetpoint().equalsIgnoreCase("Keep Current")) {
            Matcher matcher = TEMP_PATTERN.matcher(decision.getCoolingSetpoint());
            if (matcher.find()) {
                try {
                    double setpointVal = Double.parseDouble(matcher.group(1));
                    log.info("Applying recommended cooling setpoint {}°C to IDF file...", setpointVal);
                    idfModifierService.updateCoolingSchedule(setpointVal);
                } catch (Exception e) {
                    log.warn("Failed to parse setpoint numerical value from: {}", decision.getCoolingSetpoint());
                }
            }
        }

        // 6. Persist optimization record to JPA database
        try {
            OptimizationRecord record = OptimizationRecord.builder()
                    .timestamp(LocalDateTime.now())
                    .coolingSetpoint(decision.getCoolingSetpoint())
                    .hvacMode(decision.getHvac())
                    .lightingStrategy(decision.getLighting())
                    .estimatedSaving(decision.getEstimatedEnergySaving())
                    .reason(decision.getReason())
                    .build();
            optimizationRecordRepository.save(record);
            log.info("Saved optimization record to database with ID: {}", record.getId());
        } catch (Exception e) {
            log.error("Failed to persist optimization record: {}", e.getMessage(), e);
        }

        return decision;
    }
}
