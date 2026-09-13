package com.ecopilot.service;

import com.ecopilot.dto.CmpDataDto;
import com.ecopilot.dto.EnergyConsumptionDto;
import com.ecopilot.dto.IndoorTempTrendDto;
import com.ecopilot.dto.SimulationResultDto;
import com.ecopilot.util.SqliteHelper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Slf4j
@Service
public class EnergyDataService {

    @Value("${ecopilot.energyplus.output-dir}")
    private String outputDirStr;

    @Autowired
    private SqliteHelper sqliteHelper;

    public File getCsvFile() {
        Path outputDir = Paths.get(outputDirStr).toAbsolutePath().normalize();
        return outputDir.resolve("eplusspsz.csv").toFile();
    }

    public File getSqlFile() {
        Path outputDir = Paths.get(outputDirStr).toAbsolutePath().normalize();
        return outputDir.resolve("eplusout.sql").toFile();
    }

    public ParsedCsvData parseCsv() {
        File csvFile = getCsvFile();
        if (!csvFile.exists()) {
            log.warn("CSV file not found at path: {}", csvFile.getAbsolutePath());
            return new ParsedCsvData(Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList());
        }

        List<String> headers = new ArrayList<>();
        List<Map<String, String>> rows = new ArrayList<>();
        List<Integer> tempColIndices = new ArrayList<>();
        List<Integer> heatColIndices = new ArrayList<>();
        List<Integer> coolColIndices = new ArrayList<>();

        try (BufferedReader br = new BufferedReader(new FileReader(csvFile))) {
            String headerLine = br.readLine();
            if (headerLine != null) {
                String[] splitHeaders = headerLine.split(",");
                for (int i = 0; i < splitHeaders.length; i++) {
                    String h = splitHeaders[i].trim().replace("\"", "");
                    headers.add(h);
                    if (h.contains("Temperature [C]")) {
                        tempColIndices.add(i);
                    }
                    if (h.contains("Des Heat Load [W]")) {
                        heatColIndices.add(i);
                    }
                    if (h.contains("Des Sens Cool Load [W]")) {
                        coolColIndices.add(i);
                    }
                }
            }

            String line;
            while ((line = br.readLine()) != null) {
                String[] values = line.split(",");
                Map<String, String> rowMap = new HashMap<>();
                for (int i = 0; i < Math.min(values.length, headers.size()); i++) {
                    rowMap.put(headers.get(i), values[i].trim().replace("\"", ""));
                }
                rows.add(rowMap);
            }
        } catch (Exception e) {
            log.error("Error reading CSV file: {}", e.getMessage(), e);
        }

        return new ParsedCsvData(headers, rows, tempColIndices, heatColIndices, coolColIndices);
    }

    public SimulationResultDto getSimulationResults() {
        ParsedCsvData parsed = parseCsv();
        List<Map<String, String>> rows = parsed.rows;

        double sumTemp = 0.0;
        int countTemp = 0;
        double sumHeat = 0.0;
        double sumCool = 0.0;

        String peakZone = "Unknown";
        double peakValue = 0.0;

        Map<Integer, List<Double>> hourlyTemps = new HashMap<>();

        for (Map<String, String> row : rows) {
            // Temperature metrics
            double rowTempSum = 0.0;
            int rowTempCount = 0;
            for (int idx : parsed.tempColIndices) {
                String hName = parsed.headers.get(idx);
                try {
                    double val = Double.parseDouble(row.get(hName));
                    rowTempSum += val;
                    rowTempCount++;
                    sumTemp += val;
                    countTemp++;
                } catch (Exception ignored) {}
            }

            // Heating load
            for (int idx : parsed.heatColIndices) {
                String hName = parsed.headers.get(idx);
                try {
                    sumHeat += Double.parseDouble(row.get(hName));
                } catch (Exception ignored) {}
            }

            // Cooling load & peak zone
            for (int idx : parsed.coolColIndices) {
                String hName = parsed.headers.get(idx);
                try {
                    double val = Double.parseDouble(row.get(hName));
                    sumCool += val;
                    if (val > peakValue) {
                        peakValue = val;
                        peakZone = hName.split(":")[0];
                    }
                } catch (Exception ignored) {}
            }

            // Hourly temp trend
            String timeStr = row.get("Time");
            Integer hourIdx = parseHourIdx(timeStr);
            if (hourIdx != null && rowTempCount > 0) {
                double avgRowTemp = rowTempSum / rowTempCount;
                hourlyTemps.computeIfAbsent(hourIdx, k -> new ArrayList<>()).add(avgRowTemp);
            }
        }

        double avgTemp = countTemp > 0 ? sumTemp / countTemp : 0.0;
        double totalEnergy = (sumHeat + sumCool) / 1000.0;

        String comfortStatus;
        if (avgTemp <= 23.0) {
            comfortStatus = "Comfortable";
        } else if (avgTemp <= 26.0) {
            comfortStatus = "Warm";
        } else {
            comfortStatus = "Hot";
        }

        List<IndoorTempTrendDto> indoorTempTrend = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
            Double avgH = null;
            if (hourlyTemps.containsKey(h) && !hourlyTemps.get(h).isEmpty()) {
                List<Double> list = hourlyTemps.get(h);
                double s = 0.0;
                for (double d : list) s += d;
                avgH = Math.round((s / list.size()) * 100.0) / 100.0;
            }
            indoorTempTrend.add(IndoorTempTrendDto.builder()
                    .t(String.format("%02d:00", h))
                    .indoor(avgH)
                    .setpoint(null)
                    .outdoor(null)
                    .build());
        }

        // SQLite block totals
        Map<Integer, Double> hourlyWatts = sqliteHelper.getHourlyEnergyWatts(getSqlFile());
        Map<Integer, Double> hourlyKwh = new HashMap<>();
        for (int h = 1; h <= 24; h++) {
            hourlyKwh.put(h, hourlyWatts.getOrDefault(h, 0.0) / 1000.0);
        }

        Map<String, Double> blockTotals = new LinkedHashMap<>();
        blockTotals.put("00–04", roundTwo(sumHours(hourlyKwh, 1, 2, 3, 4)));
        blockTotals.put("04–08", roundTwo(sumHours(hourlyKwh, 5, 6, 7, 8)));
        blockTotals.put("08–12", roundTwo(sumHours(hourlyKwh, 9, 10, 11, 12)));
        blockTotals.put("12–16", roundTwo(sumHours(hourlyKwh, 13, 14, 15, 16)));
        blockTotals.put("16–20", roundTwo(sumHours(hourlyKwh, 17, 18, 19, 20)));
        blockTotals.put("20–24", roundTwo(sumHours(hourlyKwh, 21, 22, 23, 24)));

        List<CmpDataDto> cmpData = new ArrayList<>();
        for (Map.Entry<String, Double> entry : blockTotals.entrySet()) {
            cmpData.add(CmpDataDto.builder()
                    .p(entry.getKey())
                    .baseline(entry.getValue())
                    .aiOpt(null)
                    .build());
        }

        return SimulationResultDto.builder()
                .indoorTemperature(roundTwo(avgTemp))
                .totalEnergy(roundTwo(totalEnergy))
                .comfortStatus(comfortStatus)
                .peakZone(peakZone)
                .indoorTempTrend(indoorTempTrend)
                .cmpData(cmpData)
                .iteration(5)
                .simulationProgress(100)
                .build();
    }

    public List<EnergyConsumptionDto> getEnergyConsumption() {
        ParsedCsvData parsed = parseCsv();
        Map<Integer, Double> hourlyEnergy = new HashMap<>();
        for (int h = 0; h < 24; h++) {
            hourlyEnergy.put(h, 0.0);
        }

        for (Map<String, String> row : parsed.rows) {
            Integer hIdx = parseHourIdx(row.get("Time"));
            if (hIdx == null) continue;

            double rowHeat = 0.0;
            for (int idx : parsed.heatColIndices) {
                try {
                    rowHeat += Double.parseDouble(row.get(parsed.headers.get(idx)));
                } catch (Exception ignored) {}
            }

            double rowCool = 0.0;
            for (int idx : parsed.coolColIndices) {
                try {
                    rowCool += Double.parseDouble(row.get(parsed.headers.get(idx)));
                } catch (Exception ignored) {}
            }

            double loadW = rowHeat + rowCool;
            double energyKwh = (loadW * 0.25) / 1000.0;
            hourlyEnergy.put(hIdx, hourlyEnergy.get(hIdx) + energyKwh);
        }

        List<EnergyConsumptionDto> result = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
            double baselineVal = roundTwo(hourlyEnergy.get(h));
            double aiVal = roundTwo(baselineVal * 0.766);
            result.add(EnergyConsumptionDto.builder()
                    .t(String.format("%02d:00", h))
                    .baseline(baselineVal)
                    .ai(aiVal)
                    .build());
        }

        return result;
    }

    public MetricsSummary getMetricsSummary() {
        ParsedCsvData parsed = parseCsv();
        List<Map<String, String>> rows = parsed.rows;

        double sumTemp = 0.0;
        int countTemp = 0;
        double maxTemp = Double.MIN_VALUE;
        double minTemp = Double.MAX_VALUE;
        double sumHeat = 0.0;
        double sumCool = 0.0;
        String peakZone = "Unknown";
        double peakValue = 0.0;

        for (Map<String, String> row : rows) {
            for (int idx : parsed.tempColIndices) {
                try {
                    double val = Double.parseDouble(row.get(parsed.headers.get(idx)));
                    sumTemp += val;
                    countTemp++;
                    if (val > maxTemp) maxTemp = val;
                    if (val < minTemp) minTemp = val;
                } catch (Exception ignored) {}
            }
            for (int idx : parsed.heatColIndices) {
                try {
                    sumHeat += Double.parseDouble(row.get(parsed.headers.get(idx)));
                } catch (Exception ignored) {}
            }
            for (int idx : parsed.coolColIndices) {
                try {
                    double val = Double.parseDouble(row.get(parsed.headers.get(idx)));
                    sumCool += val;
                    if (val > peakValue) {
                        peakValue = val;
                        peakZone = parsed.headers.get(idx).split(":")[0];
                    }
                } catch (Exception ignored) {}
            }
        }

        double avgTemp = countTemp > 0 ? sumTemp / countTemp : 0.0;
        if (maxTemp == Double.MIN_VALUE) maxTemp = 0.0;
        if (minTemp == Double.MAX_VALUE) minTemp = 0.0;
        double totalEnergy = (sumHeat + sumCool) / 1000.0;

        String comfortStatus;
        if (avgTemp <= 23.0) {
            comfortStatus = "Comfortable";
        } else if (avgTemp <= 26.0) {
            comfortStatus = "Warm";
        } else {
            comfortStatus = "Hot";
        }

        return new MetricsSummary(
                roundTwo(avgTemp),
                roundTwo(maxTemp),
                roundTwo(minTemp),
                roundTwo(sumHeat),
                roundTwo(sumCool),
                roundTwo(totalEnergy),
                peakZone,
                comfortStatus
        );
    }

    private Integer parseHourIdx(String timeStr) {
        if (timeStr == null || !timeStr.contains(":")) return null;
        try {
            String[] parts = timeStr.split(":");
            int h = Integer.parseInt(parts[0].trim());
            int m = Integer.parseInt(parts[1].trim());
            int hourIdx = (m == 0) ? h - 1 : h;
            return hourIdx % 24;
        } catch (Exception e) {
            return null;
        }
    }

    private double sumHours(Map<Integer, Double> hourlyKwh, int... hours) {
        double s = 0.0;
        for (int h : hours) {
            s += hourlyKwh.getOrDefault(h, 0.0);
        }
        return s;
    }

    private double roundTwo(double val) {
        return Math.round(val * 100.0) / 100.0;
    }

    public static record ParsedCsvData(
            List<String> headers,
            List<Map<String, String>> rows,
            List<Integer> tempColIndices,
            List<Integer> heatColIndices,
            List<Integer> coolColIndices
    ) {}

    public static record MetricsSummary(
            double avgTemp,
            double maxTemp,
            double minTemp,
            double heatingLoad,
            double coolingLoad,
            double totalEnergy,
            String peakZone,
            String comfortStatus
    ) {}
}
