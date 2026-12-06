package com.example.mtp.dashboard;

import com.example.mtp.airquality.Metric;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Paired values of two metrics from the same readings.
 *
 * @param coefficient Pearson correlation over all matching readings, or null below two samples
 * @param samples     number of matching readings (may exceed the points returned)
 * @param truncated   true when {@code points} is an even sample of the matching readings, not all of them
 */
public record Correlation(
        Metric x,
        Metric y,
        BigDecimal coefficient,
        long samples,
        List<Point> points,
        boolean truncated) {

    public Correlation {
        points = List.copyOf(points);
    }

    public record Point(
            String sensorId,
            String locationName,
            String siteType,
            Instant timestamp,
            BigDecimal x,
            BigDecimal y) {
    }

    /** Coefficient and sample count, computed by the database over every matching reading. */
    public record Summary(BigDecimal coefficient, long samples) {
    }
}
