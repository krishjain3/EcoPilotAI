package com.ecopilot.service;

import com.ecopilot.client.OllamaClient;
import com.ecopilot.dto.OptimizationDecisionDto;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;

@SpringBootTest
public class LlmServiceTest {

    @Autowired
    private LlmService llmService;

    @MockBean
    private OllamaClient ollamaClient;

    @Test
    void testGetOptimizationDecisionSuccess() throws Exception {
        String mockResponse = """
            {
                "Cooling Setpoint": "24°C",
                "HVAC": "Cooling",
                "Lighting": "Reduce to 80%",
                "Estimated Energy Saving": "15%",
                "Reason": "Optimizing indoor comfort and saving energy."
            }
            """;

        Mockito.when(ollamaClient.generateChatResponse(anyString())).thenReturn(mockResponse);

        EnergyDataService.MetricsSummary metrics = new EnergyDataService.MetricsSummary(
                24.5, 26.0, 22.0, 100.0, 500.0, 12.5, "PERIMETER_1", "Comfortable"
        );

        OptimizationDecisionDto decision = llmService.getOptimizationDecision(metrics);

        assertNotNull(decision);
        assertEquals("24°C", decision.getCoolingSetpoint());
        assertEquals("Cooling", decision.getHvac());
        assertEquals("Reduce to 80%", decision.getLighting());
        assertEquals("15%", decision.getEstimatedEnergySaving());
    }

    @Test
    void testGetOptimizationDecisionFallback() throws Exception {
        Mockito.when(ollamaClient.generateChatResponse(anyString())).thenThrow(new RuntimeException("Connection refused"));

        EnergyDataService.MetricsSummary metrics = new EnergyDataService.MetricsSummary(
                26.5, 28.0, 24.0, 100.0, 800.0, 20.0, "PERIMETER_1", "Hot"
        );

        OptimizationDecisionDto decision = llmService.getOptimizationDecision(metrics);

        assertNotNull(decision);
        assertEquals("23°C", decision.getCoolingSetpoint());
        assertEquals("Reduce to 80%", decision.getLighting());
        assertTrue(decision.getReason().contains("LLM Fallback Mode"));
    }
}
