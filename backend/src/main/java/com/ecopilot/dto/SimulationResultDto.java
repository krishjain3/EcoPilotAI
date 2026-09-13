package com.ecopilot.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulationResultDto {

    @JsonProperty("indoor_temperature")
    private Double indoorTemperature;

    @JsonProperty("total_energy")
    private Double totalEnergy;

    @JsonProperty("comfort_status")
    private String comfortStatus;

    @JsonProperty("peak_zone")
    private String peakZone;

    @JsonProperty("indoor_temp_trend")
    private List<IndoorTempTrendDto> indoorTempTrend;

    @JsonProperty("cmp_data")
    private List<CmpDataDto> cmpData;

    @JsonProperty("iteration")
    private Integer iteration;

    @JsonProperty("simulation_progress")
    private Integer simulationProgress;
}
