package com.example.mtp.importing.domain;

import java.util.LinkedHashMap;
import java.util.Map;

/** Builds raw CSV rows for tests, starting from line 2 of the 2 December 2026 export. */
final class RowFixture {

    private final Map<String, String> values = new LinkedHashMap<>();
    private long lineNumber = 2;

    private RowFixture() {
    }

    static RowFixture line2() {
        var fixture = new RowFixture();
        fixture.values.put("guid", "200b2903-4642-4c45-8d03-f17af4d375c1");
        fixture.values.put("sensor_id", "MCR-008");
        fixture.values.put("location_name", "A6 Stockport Road, Levenshulme");
        fixture.values.put("time_stamp", "2026-12-02T06:06:05Z");
        fixture.values.put("lat", "53.443922");
        fixture.values.put("long", "-2.193078");
        fixture.values.put("site_type", "suburban_roadside");
        fixture.values.put("CO2_ppm", "439.0");
        fixture.values.put("O3_ugm3", "46.2");
        fixture.values.put("NO_ugm3", "20.6");
        fixture.values.put("NO2_ugm3", "23.7");
        fixture.values.put("NOx_ugm3", "55.2");
        fixture.values.put("CO_mgm3", "0.49");
        fixture.values.put("PM2_5_ugm3", "11.4");
        fixture.values.put("PM10_ugm3", "18.0");
        fixture.values.put("temperature_c", "3.0");
        fixture.values.put("humidity_pct", "85.0");
        fixture.values.put("pressure_hpa", "1015.8");
        fixture.values.put("wind_speed_ms", "3.9");
        fixture.values.put("wind_dir", "SW");
        fixture.values.put("vehicle_count_15min", "148");
        fixture.values.put("avg_vehicle_speed_kmh", "36.4");
        fixture.values.put("battery_v", "4.12");
        fixture.values.put("signal_dbm", "-64");
        fixture.values.put("status", "OK");
        return fixture;
    }

    RowFixture with(String header, String value) {
        values.put(header, value);
        return this;
    }

    RowFixture without(String header) {
        values.remove(header);
        return this;
    }

    RowFixture atLine(long line) {
        this.lineNumber = line;
        return this;
    }

    RawCsvRow toRow() {
        return new RawCsvRow(lineNumber, values);
    }
}
