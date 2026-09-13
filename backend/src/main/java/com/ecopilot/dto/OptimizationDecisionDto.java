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
public class OptimizationDecisionDto {

    @JsonProperty("Cooling Setpoint")
    private String coolingSetpoint;

    @JsonProperty("HVAC")
    private String hvac;

    @JsonProperty("Lighting")
    private String lighting;

    @JsonProperty("Estimated Energy Saving")
    private String estimatedEnergySaving;

    @JsonProperty("Reason")
    private String reason;
}
