package com.example.mtp.airquality;

import java.math.BigDecimal;
import java.util.Objects;

/** Traffic counted by the roadside unit in the 15 minutes around a reading. */
public record TrafficCount(int vehicleCount15Min, BigDecimal averageSpeedKmh) {

    public TrafficCount {
        if (vehicleCount15Min < 0) {
            throw new IllegalArgumentException("vehicleCount15Min must not be negative but was " + vehicleCount15Min);
        }
        Objects.requireNonNull(averageSpeedKmh, "averageSpeedKmh");
    }
}
