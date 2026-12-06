package com.example.mtp.airquality;

import java.math.BigDecimal;
import java.util.Objects;

/** Battery and radio state of the sensor when the reading was sent. */
public record DeviceHealth(BigDecimal batteryVolts, int signalDbm) {

    public DeviceHealth {
        Objects.requireNonNull(batteryVolts, "batteryVolts");
    }
}
