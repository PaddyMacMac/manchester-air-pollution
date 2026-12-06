package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Pollutant;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * The columns of the combined export: one row per site and reading time, with the AQMesh pod's air
 * quality, weather and health and the VivaCity traffic counts. Header matching ignores case and
 * surrounding spaces.
 */
public enum CsvColumn {
    GUID("guid"),
    SENSOR_ID("sensor_id"),
    LOCATION_NAME("location_name"),
    TIME_STAMP("time_stamp"),
    LAT("lat"),
    LONG("long"),
    SITE_TYPE("site_type"),
    CO2_PPM("CO2_ppm"),
    O3_UGM3("O3_ugm3"),
    NO_UGM3("NO_ugm3"),
    NO2_UGM3("NO2_ugm3"),
    NOX_UGM3("NOx_ugm3"),
    CO_MGM3("CO_mgm3"),
    PM2_5_UGM3("PM2_5_ugm3"),
    PM10_UGM3("PM10_ugm3"),
    TEMPERATURE_C("temperature_c"),
    HUMIDITY_PCT("humidity_pct"),
    PRESSURE_HPA("pressure_hpa"),
    WIND_SPEED_MS("wind_speed_ms"),
    WIND_DIR("wind_dir"),
    VEHICLE_COUNT_15MIN("vehicle_count_15min"),
    AVG_VEHICLE_SPEED_KMH("avg_vehicle_speed_kmh"),
    BATTERY_V("battery_v"),
    SIGNAL_DBM("signal_dbm"),
    STATUS("status"),
    /** Optional: written by the cleaning step, e.g. {@code O3_ZERO_FILLED;SENSOR_CHECK_CAL}. */
    QC_FLAG("qc_flag", false);

    private final String header;
    private final boolean required;

    CsvColumn(String header) {
        this(header, true);
    }

    CsvColumn(String header, boolean required) {
        this.header = header;
        this.required = required;
    }

    public String header() {
        return header;
    }

    public boolean required() {
        return required;
    }

    /** Lower-case form used to look values up in a {@link RawCsvRow}. */
    public String key() {
        return keyOf(header);
    }

    public static String keyOf(String header) {
        return header.strip().toLowerCase(Locale.ROOT);
    }

    /** Required headers that the given header row does not contain, in file order. */
    public static List<String> missingRequired(Collection<String> headers) {
        var present = headers.stream().map(CsvColumn::keyOf).collect(Collectors.toSet());
        return Arrays.stream(values())
                .filter(CsvColumn::required)
                .filter(column -> !present.contains(column.key()))
                .map(CsvColumn::header)
                .toList();
    }

    public static CsvColumn of(Pollutant pollutant) {
        return switch (pollutant) {
            case CO2 -> CO2_PPM;
            case O3 -> O3_UGM3;
            case NO -> NO_UGM3;
            case NO2 -> NO2_UGM3;
            case NOX -> NOX_UGM3;
            case CO -> CO_MGM3;
            case PM2_5 -> PM2_5_UGM3;
            case PM10 -> PM10_UGM3;
        };
    }
}
