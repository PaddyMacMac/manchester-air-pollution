package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Pollutant;

import java.util.List;
import java.util.Objects;

/**
 * A literal that a sensor writes instead of a real value when it cannot measure.
 * Matching values are stored as 0.0 and marked {@code ZERO_FILLED}.
 *
 * <p>The AQMesh readings give every concentration one decimal place. When ozone bottoms out under
 * heavy NO2 the cell holds the bare integer {@code 2} instead, which is why the rule matches the
 * exact text {@code "2"} and not the number 2.0.
 */
public record PlaceholderRule(Pollutant pollutant, String literal) {

    public static final List<PlaceholderRule> AQMESH_DEFAULTS = List.of(new PlaceholderRule(Pollutant.O3, "2"));

    public PlaceholderRule {
        Objects.requireNonNull(pollutant, "pollutant");
        Objects.requireNonNull(literal, "literal");
    }

    public boolean matches(Pollutant candidate, String rawValue) {
        return pollutant == candidate && literal.equals(rawValue);
    }
}
