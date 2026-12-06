package com.example.mtp.importing.application;

import com.example.mtp.importing.domain.CsvColumn;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Builds small CSV documents in the combined AQMesh and VivaCity layout, for tests. */
final class CsvText {

    private final List<String> headers;
    private final List<Map<String, String>> lines = new ArrayList<>();

    private CsvText(List<String> headers) {
        this.headers = headers;
    }

    static CsvText export() {
        return new CsvText(Arrays.stream(CsvColumn.values())
                .filter(CsvColumn::required)
                .map(CsvColumn::header)
                .toList());
    }

    static CsvText withHeaders(String... headers) {
        return new CsvText(List.of(headers));
    }

    /** Adds a valid reading; {@code overrides} replace cells as alternating header/value pairs. */
    CsvText line(String guid, String sensorId, String timestamp, String... overrides) {
        var values = new LinkedHashMap<String, String>();
        values.put("guid", guid);
        values.put("sensor_id", sensorId);
        values.put("location_name", "Princess Road / Moss Side");
        values.put("time_stamp", timestamp);
        values.put("lat", "53.453989");
        values.put("long", "-2.247985");
        values.put("site_type", "urban_roadside");
        values.put("CO2_ppm", "476.8");
        values.put("O3_ugm3", "26.8");
        values.put("NO_ugm3", "31.3");
        values.put("NO2_ugm3", "45.2");
        values.put("NOx_ugm3", "93.1");
        values.put("CO_mgm3", "0.77");
        values.put("PM2_5_ugm3", "15.8");
        values.put("PM10_ugm3", "29.8");
        values.put("temperature_c", "3.4");
        values.put("humidity_pct", "87.6");
        values.put("pressure_hpa", "1015.5");
        values.put("wind_speed_ms", "1.3");
        values.put("wind_dir", "SE");
        values.put("vehicle_count_15min", "195");
        values.put("avg_vehicle_speed_kmh", "31.5");
        values.put("battery_v", "3.87");
        values.put("signal_dbm", "-60");
        values.put("status", "OK");
        for (var index = 0; index + 1 < overrides.length; index += 2) {
            values.put(overrides[index], overrides[index + 1]);
        }
        lines.add(values);
        return this;
    }

    String text() {
        var text = new StringBuilder(String.join(",", headers)).append('\n');
        for (var values : lines) {
            text.append(String.join(",", headers.stream().map(header -> values.getOrDefault(header, "")).toList()))
                    .append('\n');
        }
        return text.toString();
    }
}
