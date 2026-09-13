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
public class CmpDataDto {

    private String p;

    @JsonProperty("Baseline")
    private Double baseline;

    @JsonProperty("AI Opt.")
    private Double aiOpt;
}
