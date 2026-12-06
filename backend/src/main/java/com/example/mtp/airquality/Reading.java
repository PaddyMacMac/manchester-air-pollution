package com.example.mtp.airquality;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * One visit of a sensor: where and when it was, what it measured, the weather, the traffic
 * and the device state. Immutable; the measurement list is copied on construction.
 */
public record Reading(
        UUID readingId,
        Sensor sensor,
        Instant timestamp,
        GeoPoint position,
        SensorStatus status,
        List<PollutantMeasurement> measurements,
        WeatherObservation weather,
        TrafficCount traffic,
        DeviceHealth device) {

    public Reading {
        Objects.requireNonNull(readingId, "readingId");
        Objects.requireNonNull(sensor, "sensor");
        Objects.requireNonNull(timestamp, "timestamp");
        Objects.requireNonNull(position, "position");
        Objects.requireNonNull(status, "status");
        Objects.requireNonNull(weather, "weather");
        Objects.requireNonNull(traffic, "traffic");
        Objects.requireNonNull(device, "device");
        measurements = List.copyOf(measurements);
        requireOneValuePerPollutant(measurements);
    }

    public Optional<PollutantMeasurement> measurement(Pollutant pollutant) {
        return measurements.stream()
                .filter(measurement -> measurement.pollutant() == pollutant)
                .findFirst();
    }

    public long zeroFilledCount() {
        return measurements.stream().filter(PollutantMeasurement::isZeroFilled).count();
    }

    private static void requireOneValuePerPollutant(List<PollutantMeasurement> measurements) {
        var seen = EnumSet.noneOf(Pollutant.class);
        for (var measurement : measurements) {
            if (!seen.add(measurement.pollutant())) {
                throw new IllegalArgumentException("duplicate measurement for " + measurement.pollutant().code());
            }
        }
    }
}
