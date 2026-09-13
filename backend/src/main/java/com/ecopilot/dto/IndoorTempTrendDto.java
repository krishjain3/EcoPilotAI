package com.ecopilot.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IndoorTempTrendDto {

    private String t;

    @JsonProperty("Indoor")
    private Double indoor;

    @JsonProperty("Setpoint")
    private Double setpoint;

    @JsonProperty("Outdoor")
    private Double outdoor;
}
