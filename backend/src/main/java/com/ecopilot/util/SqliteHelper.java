package com.ecopilot.util;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.File;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Component
public class SqliteHelper {

    public Map<Integer, Double> getHourlyEnergyWatts(File sqlFile) {
        Map<Integer, Double> hourlyWatts = new HashMap<>();
        if (!sqlFile.exists()) {
            log.warn("SQLite file does not exist at path: {}", sqlFile.getAbsolutePath());
            return hourlyWatts;
        }

        String jdbcUrl = "jdbc:sqlite:" + sqlFile.getAbsolutePath();

        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {
            int epIndex = 4;
            String epQuery = "SELECT EnvironmentPeriodIndex FROM EnvironmentPeriods WHERE EnvironmentName = 'JULY' LIMIT 1;";
            try (PreparedStatement epStmt = conn.prepareStatement(epQuery);
                 ResultSet epRs = epStmt.executeQuery()) {
                if (epRs.next()) {
                    epIndex = epRs.getInt(1);
                }
            }

            String mainQuery = """
                SELECT t.Hour, AVG(total_val)
                FROM (
                    SELECT rd.TimeIndex, SUM(rd.Value) as total_val
                    FROM ReportData rd
                    JOIN ReportDataDictionary rdd ON rd.ReportDataDictionaryIndex = rdd.ReportDataDictionaryIndex
                    WHERE rdd.Name IN ('Zone Air System Sensible Heating Rate', 'Zone Air System Sensible Cooling Rate')
                    GROUP BY rd.TimeIndex
                ) sub
                JOIN Time t ON sub.TimeIndex = t.TimeIndex
                WHERE t.EnvironmentPeriodIndex = ?
                GROUP BY t.Hour;
            """;

            try (PreparedStatement stmt = conn.prepareStatement(mainQuery)) {
                stmt.setInt(1, epIndex);
                try (ResultSet rs = stmt.executeQuery()) {
                    while (rs.next()) {
                        int hour = rs.getInt(1);
                        double avgWatts = rs.getDouble(2);
                        hourlyWatts.put(hour, avgWatts);
                    }
                }
            }
        } catch (Exception e) {
            log.error("Error querying SQLite file for hourly energy: {}", e.getMessage(), e);
        }

        return hourlyWatts;
    }

    public String getHvacStatusForHour(File sqlFile, int hourOneIndexed) {
        if (!sqlFile.exists()) {
            log.warn("SQLite file does not exist at path: {}", sqlFile.getAbsolutePath());
            return "Idle";
        }

        String jdbcUrl = "jdbc:sqlite:" + sqlFile.getAbsolutePath();

        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {
            int epIndex = 4;
            String epQuery = "SELECT EnvironmentPeriodIndex FROM EnvironmentPeriods WHERE EnvironmentName = 'JULY' LIMIT 1;";
            try (PreparedStatement epStmt = conn.prepareStatement(epQuery);
                 ResultSet epRs = epStmt.executeQuery()) {
                if (epRs.next()) {
                    epIndex = epRs.getInt(1);
                }
            }

            double heatW = getAvgRate(conn, epIndex, hourOneIndexed, "Zone Air System Sensible Heating Rate");
            double coolW = getAvgRate(conn, epIndex, hourOneIndexed, "Zone Air System Sensible Cooling Rate");

            if (coolW > heatW && coolW > 10.0) {
                return "Cooling";
            } else if (heatW > coolW && heatW > 10.0) {
                return "Heating";
            } else if (coolW > 0.0 || heatW > 0.0) {
                return "Standby";
            } else {
                return "Idle";
            }
        } catch (Exception e) {
            log.error("Error determining HVAC status from SQLite: {}", e.getMessage(), e);
            return "Idle";
        }
    }

    private double getAvgRate(Connection conn, int epIndex, int hour, String rateName) throws Exception {
        String query = """
            SELECT AVG(rd.Value)
            FROM ReportData rd
            JOIN ReportDataDictionary rdd ON rd.ReportDataDictionaryIndex = rdd.ReportDataDictionaryIndex
            JOIN Time t ON rd.TimeIndex = t.TimeIndex
            WHERE rdd.Name = ?
              AND t.EnvironmentPeriodIndex = ?
              AND t.Hour = ?;
        """;
        try (PreparedStatement stmt = conn.prepareStatement(query)) {
            stmt.setString(1, rateName);
            stmt.setInt(2, epIndex);
            stmt.setInt(3, hour);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return rs.getDouble(1);
                }
            }
        }
        return 0.0;
    }
}
