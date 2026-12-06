package com.example.mtp.airquality;

import java.util.Objects;

/**
 * Where a guide's levels change for one pollutant, in the pollutant's own unit. Values up to and
 * including {@code safeUpTo} are {@link HealthBand#SAFE}, values up to and including
 * {@code warningUpTo} are {@link HealthBand#WARNING}, and anything higher is {@link HealthBand#HIGH}.
 *
 * @param averaging the averaging period the guide's figures are defined for, e.g. "24-hour mean"
 */
public record BandLimits(double safeUpTo, double warningUpTo, String averaging) {

    public BandLimits {
        if (!Double.isFinite(safeUpTo) || !Double.isFinite(warningUpTo) || safeUpTo < 0) {
            throw new IllegalArgumentException("Band limits must be finite and not negative.");
        }
        if (warningUpTo <= safeUpTo) {
            throw new IllegalArgumentException("The warning limit must be above the safe limit.");
        }
        Objects.requireNonNull(averaging, "averaging");
        if (averaging.isBlank()) {
            throw new IllegalArgumentException("The averaging period must be named.");
        }
    }

    public HealthBand classify(double value) {
        if (!Double.isFinite(value)) {
            throw new IllegalArgumentException("Only finite values can be classified.");
        }
        if (value <= safeUpTo) {
            return HealthBand.SAFE;
        }
        return value <= warningUpTo ? HealthBand.WARNING : HealthBand.HIGH;
    }

    /** The values {@link #classify} puts in {@code band}. */
    public ValueRange rangeOf(HealthBand band) {
        return switch (band) {
            case SAFE -> new ValueRange(Double.NEGATIVE_INFINITY, safeUpTo);
            case WARNING -> new ValueRange(safeUpTo, warningUpTo);
            case HIGH -> new ValueRange(warningUpTo, Double.POSITIVE_INFINITY);
        };
    }
}
