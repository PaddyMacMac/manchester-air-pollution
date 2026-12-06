package com.example.mtp.dashboard;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * A sensor with its average position and the span of its readings.
 * Position and dates are null for a sensor without readings.
 */
public record SensorSummary(
        String sensorId,
        String locationName,
        String siteType,
        BigDecimal latitude,
        BigDecimal longitude,
        long readingCount,
        Instant firstReading,
        Instant lastReading) {
}
