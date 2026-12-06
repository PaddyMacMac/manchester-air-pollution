package com.example.mtp.importing;

import lombok.Builder;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Result of an import that could be read. Only the first {@code errors} are listed;
 * {@code errorsTruncated} says whether more lines were rejected than shown.
 * {@code firstReadingAt} and {@code lastReadingAt} are null when no line was valid.
 */
@Builder
public record ImportReport(
        UUID importId,
        SourceType sourceType,
        String sourceName,
        String requestedBy,
        ImportStatus status,
        int rowsRead,
        int rowsInserted,
        int rowsDuplicate,
        int rowsRejected,
        List<RowError> errors,
        boolean errorsTruncated,
        List<String> sensorIds,
        Instant firstReadingAt,
        Instant lastReadingAt,
        Instant startedAt,
        Instant finishedAt) {

    public ImportReport {
        errors = errors == null ? List.of() : List.copyOf(errors);
        sensorIds = sensorIds == null ? List.of() : List.copyOf(sensorIds);
    }
}
