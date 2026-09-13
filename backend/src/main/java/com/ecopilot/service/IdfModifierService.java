package com.ecopilot.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
public class IdfModifierService {

    @Value("${ecopilot.energyplus.idf-path}")
    private String idfPathStr;

    public void updateCoolingSchedule(double newSetpoint) {
        try {
            Path idfPath = Paths.get(idfPathStr).toAbsolutePath().normalize();
            if (!Files.exists(idfPath)) {
                log.warn("IDF file not found at path: {}", idfPath);
                return;
            }

            List<String> lines = Files.readAllLines(idfPath, StandardCharsets.UTF_8);
            List<String> updated = new ArrayList<>();
            boolean insideSchedule = false;

            for (String line : lines) {
                if (line.contains("Schedule:Compact,")) {
                    insideSchedule = false;
                }
                if (line.contains("Clg-SetP-Sch,")) {
                    insideSchedule = true;
                }

                if (insideSchedule) {
                    line = line.replaceAll("Until:\\s*24:00,\\s*\\d+(\\.\\d+)?", "Until: 24:00," + newSetpoint);
                    line = line.replaceAll("Until:\\s*20:00,\\s*\\d+(\\.\\d+)?", "Until: 20:00," + newSetpoint);
                }
                updated.add(line);
            }

            Files.write(idfPath, updated, StandardCharsets.UTF_8);
            log.info("Cooling schedule updated to {}°C in IDF file: {}", newSetpoint, idfPath);
        } catch (Exception e) {
            log.error("Failed to update cooling schedule in IDF file: {}", e.getMessage(), e);
        }
    }
}
