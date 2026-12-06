package com.example.mtp.dashboard;

import com.example.mtp.airquality.Codes;

import java.util.Optional;

/** How readings are grouped along the time axis. {@code RAW} plots every reading. */
public enum TimeBucket {
    RAW,
    HOUR,
    DAY,
    WEEK,
    MONTH;

    public static Optional<TimeBucket> fromCode(String code) {
        return Codes.lookup(TimeBucket.class, code);
    }
}
