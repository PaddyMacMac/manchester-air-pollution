package com.example.mtp.dashboard;

import java.math.BigDecimal;
import java.time.Instant;

/** One sensor's aggregate for one time bucket, as returned by the query port. */
public record SeriesPoint(
        String sensorId,
        String locationName,
        Instant bucketStart,
        BigDecimal average,
        BigDecimal minimum,
        BigDecimal maximum,
        long samples) {
}
