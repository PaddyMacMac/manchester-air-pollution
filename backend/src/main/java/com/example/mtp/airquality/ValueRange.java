package com.example.mtp.airquality;

/**
 * The values above {@code above} and up to and including {@code atMost}: the way health bands are
 * cut, so a limit belongs to the lower band. An infinite bound is open.
 */
public record ValueRange(double above, double atMost) {

    public ValueRange {
        if (Double.isNaN(above) || Double.isNaN(atMost) || above >= atMost) {
            throw new IllegalArgumentException("A value range needs a lower bound below its upper bound.");
        }
    }

    public boolean contains(double value) {
        return value > above && value <= atMost;
    }

    public boolean hasLowerBound() {
        return Double.isFinite(above);
    }

    public boolean hasUpperBound() {
        return Double.isFinite(atMost);
    }
}
