package com.example.mtp.airquality;

import java.math.BigDecimal;
import java.util.Objects;

/** Weather recorded alongside a reading. */
public record WeatherObservation(
        BigDecimal temperatureC,
        BigDecimal humidityPct,
        BigDecimal pressureHpa,
        BigDecimal windSpeedMs,
        WindDirection windDirection) {

    public WeatherObservation {
        Objects.requireNonNull(temperatureC, "temperatureC");
        Objects.requireNonNull(humidityPct, "humidityPct");
        Objects.requireNonNull(pressureHpa, "pressureHpa");
        Objects.requireNonNull(windSpeedMs, "windSpeedMs");
        Objects.requireNonNull(windDirection, "windDirection");
    }
}
