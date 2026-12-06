package com.example.mtp.airquality;

import java.util.Optional;

/** Sixteen-point compass direction the wind is blowing from. */
public enum WindDirection {
    N, NNE, NE, ENE,
    E, ESE, SE, SSE,
    S, SSW, SW, WSW,
    W, WNW, NW, NNW;

    /** Bearing in degrees clockwise from north. */
    public double degrees() {
        return ordinal() * 22.5;
    }

    public static Optional<WindDirection> fromCode(String code) {
        return Codes.lookup(WindDirection.class, code);
    }
}
