package com.ecopilot.service;

import com.ecopilot.client.OllamaClient;
import com.ecopilot.dto.OptimizationDecisionDto;
import com.ecopilot.service.EnergyDataService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.List;

@Slf4j
@Service
public class LlmService {

    @Autowired
    private OllamaClient ollamaClient;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public OptimizationDecisionDto getOptimizationDecision(EnergyDataService.MetricsSummary metrics) {
        String simTime = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"));

        String prompt = String.format("""
            You are EcoPilotAI.

            You are an expert Building Energy Management System.

            Analyse the EnergyPlus simulation results below and recommend the best energy optimisation strategy.

            Simulation Summary

            Current Time: %s

            Average Indoor Temperature: %.2f °C
            Maximum Indoor Temperature: %.2f °C
            Minimum Indoor Temperature: %.2f °C

            Heating Load: %.2f W
            Cooling Load: %.2f W

            Total HVAC Energy: %.2f kWh

            Peak Cooling Zone: %s

            Comfort Status: %s

            Objectives

            1. Reduce HVAC energy.
            2. Maintain occupant comfort.
            3. Recommend Cooling Setpoint.
            4. Recommend HVAC mode.
            5. Recommend Lighting strategy.
            6. Estimate Energy Saving.
            7. Explain the recommendation.

            Lighting MUST be one of:

            - Keep Current
            - Reduce to 90%%
            - Reduce to 80%%
            - Reduce to 70%%
            - Increase to 90%%

            HVAC MUST be one of:

            - Cooling
            - Heating
            - Ventilation
            - Eco Mode
            - Keep Current

            Return ONLY valid JSON.

            Return EXACTLY this format:

            {
                "Cooling Setpoint":"",
                "HVAC":"",
                "Lighting":"",
                "Estimated Energy Saving":"",
                "Reason":""
            }

            Do NOT return markdown.

            Do NOT return explanation outside JSON.
            """,
                simTime,
                metrics.avgTemp(),
                metrics.maxTemp(),
                metrics.minTemp(),
                metrics.heatingLoad(),
                metrics.coolingLoad(),
                metrics.totalEnergy(),
                metrics.peakZone(),
                metrics.comfortStatus()
        );

        try {
            String rawResponse = ollamaClient.generateChatResponse(prompt);
            String cleanedJson = cleanJsonString(rawResponse);
            JsonNode root = objectMapper.readTree(cleanedJson);

            String cooling = getNodeText(root, "Cooling Setpoint");
            String hvac = getNodeText(root, "HVAC");
            String lighting = getNodeText(root, "Lighting");
            String saving = getNodeText(root, "Estimated Energy Saving");
            String reason = getNodeText(root, "Reason");

            // Apply fallbacks
            if (cooling.isEmpty() || cooling.equalsIgnoreCase("data unavailable")) {
                if (metrics.avgTemp() > 25.0) {
                    cooling = "23°C";
                } else if (metrics.avgTemp() > 23.0) {
                    cooling = "24°C";
                } else {
                    cooling = "Keep Current";
                }
            }

            List<String> invalidHvacValues = Arrays.asList("", "data unavailable", "unknown", "n/a");
            if (invalidHvacValues.contains(hvac.toLowerCase())) {
                if (metrics.avgTemp() > 25.0) {
                    hvac = "Cooling";
                } else if (metrics.avgTemp() < 21.0) {
                    hvac = "Heating";
                } else {
                    hvac = "Keep Current";
                }
            }

            List<String> invalidLightingValues = Arrays.asList("", "data unavailable", "unknown", "n/a");
            if (invalidLightingValues.contains(lighting.toLowerCase())) {
                if (metrics.avgTemp() > 25.0) {
                    lighting = "Reduce to 80%";
                } else if (metrics.avgTemp() > 23.0) {
                    lighting = "Reduce to 90%";
                } else {
                    lighting = "Keep Current";
                }
            }

            if (saving.isEmpty() || saving.equalsIgnoreCase("unknown")) {
                if (metrics.coolingLoad() > metrics.heatingLoad()) {
                    saving = "15%";
                } else {
                    saving = "10%";
                }
            }

            if (reason.isEmpty()) {
                reason = "AI recommends adjusting HVAC and lighting settings while maintaining occupant comfort.";
            }

            return OptimizationDecisionDto.builder()
                    .coolingSetpoint(cooling)
                    .hvac(hvac)
                    .lighting(lighting)
                    .estimatedEnergySaving(saving)
                    .reason(reason)
                    .build();

        } catch (Exception e) {
            log.error("Optimizer / LLM Error: {}", e.getMessage(), e);

            // Apply rule-based fallbacks on exception
            String fallbackCooling = metrics.avgTemp() > 25.0 ? "23°C" : (metrics.avgTemp() > 23.0 ? "24°C" : "Keep Current");
            String fallbackLighting = metrics.avgTemp() > 25.0 ? "Reduce to 80%" : (metrics.avgTemp() > 23.0 ? "Reduce to 90%" : "Keep Current");
            String fallbackSaving = metrics.coolingLoad() > metrics.heatingLoad() ? "15%" : "10%";

            return OptimizationDecisionDto.builder()
                    .coolingSetpoint(fallbackCooling)
                    .hvac("Keep Current")
                    .lighting(fallbackLighting)
                    .estimatedEnergySaving(fallbackSaving)
                    .reason("LLM Fallback Mode: " + e.getMessage())
                    .build();
        }
    }

    private String cleanJsonString(String input) {
        if (input == null) return "{}";
        String cleaned = input.replaceAll("```json", "").replaceAll("```", "").trim();
        int firstBrace = cleaned.indexOf("{");
        int lastBrace = cleaned.lastIndexOf("}");
        if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
            cleaned = cleaned.substring(firstBrace, lastBrace + 1);
        }
        return cleaned;
    }

    private String getNodeText(JsonNode root, String fieldName) {
        JsonNode node = root.path(fieldName);
        return node.isMissingNode() || node.isNull() ? "" : node.asText().trim();
    }
}
