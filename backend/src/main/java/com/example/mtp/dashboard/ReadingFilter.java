package com.example.mtp.dashboard;

import java.time.Instant;
import java.util.Set;

/**
 * Which readings a dashboard query covers.
 *
 * @param from              inclusive start, or null for no lower bound
 * @param to                inclusive end, or null for no upper bound
 * @param sensorIds         sensors to include; empty means all
 * @param includeFlagged    include readings whose status is not OK (e.g. CHECK_CAL)
 * @param includeZeroFilled include values that were zero-filled during cleaning
 */
public record ReadingFilter(
        Instant from,
        Instant to,
        Set<String> sensorIds,
        boolean includeFlagged,
        boolean includeZeroFilled) {

    public ReadingFilter {
        sensorIds = sensorIds == null ? Set.of() : Set.copyOf(sensorIds);
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidQueryException("'from' (" + from + ") must not be after 'to' (" + to + ")");
        }
    }

    public static ReadingFilter everything() {
        return new ReadingFilter(null, null, Set.of(), true, true);
    }

    public boolean allSensors() {
        return sensorIds.isEmpty();
    }
}
