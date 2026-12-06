package com.example.mtp.dashboard;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * One metric summarised for one location, with the sensor's average position for the map.
 *
 * @param latestValue the most recent value in the filtered period: the location's current reading
 * @param latestAt    when that reading was taken
 */
public record LocationStatistics(
        String sensorId,
        String locationName,
        String siteType,
        BigDecimal latitude,
        BigDecimal longitude,
        BigDecimal average,
        BigDecimal minimum,
        BigDecimal maximum,
        long samples,
        BigDecimal latestValue,
        Instant latestAt) {
}
