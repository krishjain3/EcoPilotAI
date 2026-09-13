package com.ecopilot.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "optimization_records")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    private String coolingSetpoint;

    private String hvacMode;

    private String lightingStrategy;

    private String estimatedSaving;

    @Column(length = 2000)
    private String reason;
}
