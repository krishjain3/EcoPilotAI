package com.ecopilot.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
public class EnergyPlusService {

    @Value("${ecopilot.energyplus.executable-path}")
    private String executablePath;

    @Value("${ecopilot.energyplus.idf-path}")
    private String idfPath;

    @Value("${ecopilot.energyplus.weather-path}")
    private String weatherPath;

    @Value("${ecopilot.energyplus.output-dir}")
    private String outputDir;

    public boolean runSimulation() {
        try {
            Path outputDirPath = Paths.get(outputDir).toAbsolutePath().normalize();
            File outputDirFile = outputDirPath.toFile();
            if (!outputDirFile.exists()) {
                outputDirFile.mkdirs();
            }

            Path idfFilePath = Paths.get(idfPath).toAbsolutePath().normalize();
            Path weatherFilePath = Paths.get(weatherPath).toAbsolutePath().normalize();

            List<String> command = new ArrayList<>();
            command.add(executablePath);
            command.add("-w");
            command.add(weatherFilePath.toString());
            command.add("-d");
            command.add(outputDirPath.toString());
            command.add(idfFilePath.toString());

            log.info("Executing EnergyPlus command: {}", String.join(" ", command));

            ProcessBuilder pb = new ProcessBuilder(command);
            pb.redirectErrorStream(true);

            Process process = pb.start();

            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    log.debug("[EnergyPlus] {}", line);
                }
            }

            int exitCode = process.waitFor();
            if (exitCode == 0) {
                log.info("EnergyPlus simulation completed successfully.");
                return true;
            } else {
                log.error("EnergyPlus simulation failed with exit code: {}", exitCode);
                return false;
            }
        } catch (Exception e) {
            log.error("Exception during EnergyPlus execution: {}", e.getMessage(), e);
            return false;
        }
    }
}
