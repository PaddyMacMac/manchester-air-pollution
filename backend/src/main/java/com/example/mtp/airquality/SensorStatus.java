package com.example.mtp.airquality;

import java.util.Optional;

/** Self-reported health of a sensor at the time of a reading. */
public enum SensorStatus {
    /** Normal operation. */
    OK,
    /** The sensor asks for a calibration check; values are less trustworthy. */
    CHECK_CAL,
    /** The sensor reports a fault. */
    FAULT;

    public boolean isFlagged() {
        return this != OK;
    }

    public static Optional<SensorStatus> fromCode(String code) {
        return Codes.lookup(SensorStatus.class, code);
    }
}
