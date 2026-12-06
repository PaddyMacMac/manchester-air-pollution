package com.example.mtp.dashboard;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** The time series of one sensor, ready to plot as one line. */
public record SensorSeries(String sensorId, String locationName, List<Value> points) {

    public SensorSeries {
        points = List.copyOf(points);
    }

    public record Value(Instant timestamp, BigDecimal average, BigDecimal minimum, BigDecimal maximum, long samples) {
    }
}
