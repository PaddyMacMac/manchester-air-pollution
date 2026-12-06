package com.example.mtp.importing.application;

/**
 * What the database did with a batch's readings.
 *
 * @param inserted   new readings stored
 * @param duplicates readings skipped because the guid, or the sensor and timestamp, already existed
 */
public record StoreOutcome(int inserted, int duplicates) {

    public StoreOutcome {
        if (inserted < 0 || duplicates < 0) {
            throw new IllegalArgumentException("counts must not be negative");
        }
    }
}
