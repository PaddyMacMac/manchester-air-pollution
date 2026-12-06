package com.example.mtp.importing;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * Published by the importing module after an import stored at least one new reading. Other modules
 * react to it (the dashboard refreshes its sensor catalogue) without depending on how imports work.
 *
 * @param importId       the import that stored the readings
 * @param sourceName     the file name or URL the readings came from
 * @param rowsInserted   how many new readings were stored (always more than zero)
 * @param sensorIds      the sensors the file had readings for, sorted
 * @param firstReadingAt the earliest reading in the file
 * @param lastReadingAt  the latest reading in the file
 */
public record ReadingsImported(
        UUID importId,
        String sourceName,
        int rowsInserted,
        List<String> sensorIds,
        Instant firstReadingAt,
        Instant lastReadingAt) {

    public ReadingsImported {
        Objects.requireNonNull(importId, "importId");
        Objects.requireNonNull(sourceName, "sourceName");
        if (rowsInserted <= 0) {
            throw new IllegalArgumentException("rowsInserted must be positive");
        }
        sensorIds = List.copyOf(sensorIds);
    }

    /** The event for a completed import, or empty when it stored nothing new. */
    public static Optional<ReadingsImported> of(ImportReport report) {
        if (report.rowsInserted() == 0) {
            return Optional.empty();
        }
        return Optional.of(new ReadingsImported(report.importId(), report.sourceName(), report.rowsInserted(),
                report.sensorIds(), report.firstReadingAt(), report.lastReadingAt()));
    }
}
