package com.ecopilot.controller;

import com.ecopilot.dto.SimulationResultDto;
import com.ecopilot.dto.SimulationStatusDto;
import com.ecopilot.service.EnergyDataService;
import com.ecopilot.service.EnergyPlusService;
import com.ecopilot.repository.SimulationRunRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BuildingController.class)
public class BuildingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EnergyPlusService energyPlusService;

    @MockBean
    private EnergyDataService energyDataService;

    @MockBean
    private SimulationRunRepository simulationRunRepository;

    @Test
    void testHomeEndpoint() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("EcoPilot AI Backend Running"));
    }

    @Test
    void testStatusEndpoint() throws Exception {
        mockMvc.perform(get("/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("running"));
    }

    @Test
    void testSimulateEndpointSuccess() throws Exception {
        Mockito.when(energyPlusService.runSimulation()).thenReturn(true);
        Mockito.when(energyDataService.getSimulationResults()).thenReturn(
                SimulationResultDto.builder()
                        .indoorTemperature(24.0)
                        .totalEnergy(15.0)
                        .comfortStatus("Comfortable")
                        .peakZone("PERIMETER_1")
                        .build()
        );

        mockMvc.perform(post("/simulate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Simulation completed"));
    }

    @Test
    void testGetResultsEndpoint() throws Exception {
        Mockito.when(energyDataService.getSimulationResults()).thenReturn(
                SimulationResultDto.builder()
                        .indoorTemperature(24.5)
                        .totalEnergy(12.3)
                        .comfortStatus("Comfortable")
                        .peakZone("PERIMETER_1")
                        .indoorTempTrend(Collections.emptyList())
                        .cmpData(Collections.emptyList())
                        .iteration(5)
                        .simulationProgress(100)
                        .build()
        );

        mockMvc.perform(get("/results"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.indoor_temperature").value(24.5))
                .andExpect(jsonPath("$.comfort_status").value("Comfortable"));
    }

    @Test
    void testGetEnergyConsumptionEndpoint() throws Exception {
        Mockito.when(energyDataService.getEnergyConsumption()).thenReturn(Collections.emptyList());

        mockMvc.perform(get("/energy-consumption"))
                .andExpect(status().isOk());
    }
}
