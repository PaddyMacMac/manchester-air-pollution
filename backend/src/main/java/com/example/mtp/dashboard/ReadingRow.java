package com.example.mtp.dashboard;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * One reading flattened for the readings table.
 *
 * @param values     every metric keyed by its API code, e.g. {@code NO2}, {@code VEHICLE_COUNT}
 * @param zeroFilled API codes of values that were zero-filled during cleaning
 */
public record ReadingRow(
        UUID readingId,
        String sensorId,
        String locationName,
        String siteType,
        Instant timestamp,
        String status,
        Map<String, BigDecimal> values,
        List<String> zeroFilled) {

    public ReadingRow {
        values = Collections.unmodifiableMap(new LinkedHashMap<>(values));
        zeroFilled = List.copyOf(zeroFilled);
    }
}
