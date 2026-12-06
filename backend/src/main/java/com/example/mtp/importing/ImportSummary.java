package com.example.mtp.importing;

import java.time.Instant;
import java.util.UUID;

/** One row of the import history. {@code failureReason} is null unless the import failed. */
public record ImportSummary(
        UUID importId,
        SourceType sourceType,
        String sourceName,
        String requestedBy,
        ImportStatus status,
        int rowsRead,
        int rowsInserted,
        int rowsDuplicate,
        int rowsRejected,
        String failureReason,
        Instant startedAt,
        Instant finishedAt) {
}
