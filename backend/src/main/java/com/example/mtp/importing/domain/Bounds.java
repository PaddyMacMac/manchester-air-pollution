package com.example.mtp.importing.domain;

import java.math.BigDecimal;
import java.util.Optional;

/** Inclusive range a numeric cell must fall in; a null bound is open. */
record Bounds(BigDecimal min, BigDecimal max) {

    static Bounds between(String min, String max) {
        return new Bounds(new BigDecimal(min), new BigDecimal(max));
    }

    static Bounds atLeast(String min) {
        return new Bounds(new BigDecimal(min), null);
    }

    /** A description of the violation, or empty when the value is inside the range. */
    Optional<String> violation(BigDecimal value) {
        var tooLow = min != null && value.compareTo(min) < 0;
        var tooHigh = max != null && value.compareTo(max) > 0;
        if (tooLow || tooHigh) {
            return Optional.of(value.toPlainString() + " is outside the allowed range " + describe());
        }
        return Optional.empty();
    }

    private String describe() {
        if (max == null) {
            return ">= " + min.toPlainString();
        }
        return min.toPlainString() + " to " + max.toPlainString();
    }
}
