package com.example.mtp.airquality;

import java.math.BigDecimal;
import java.util.Objects;

/** One pollutant concentration within a reading. */
public record PollutantMeasurement(Pollutant pollutant, BigDecimal value, DataQuality quality) {

    public PollutantMeasurement {
        Objects.requireNonNull(pollutant, "pollutant");
        Objects.requireNonNull(value, "value");
        Objects.requireNonNull(quality, "quality");
        if (value.signum() < 0) {
            throw new IllegalArgumentException(pollutant.code() + " must not be negative but was " + value);
        }
    }

    public static PollutantMeasurement measured(Pollutant pollutant, BigDecimal value) {
        return new PollutantMeasurement(pollutant, value, DataQuality.MEASURED);
    }

    public static PollutantMeasurement zeroFilled(Pollutant pollutant) {
        return new PollutantMeasurement(pollutant, BigDecimal.ZERO.setScale(1), DataQuality.ZERO_FILLED);
    }

    public boolean isZeroFilled() {
        return quality == DataQuality.ZERO_FILLED;
    }
}
