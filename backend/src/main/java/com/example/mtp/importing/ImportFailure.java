package com.example.mtp.importing;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** An import that produced nothing, with the reason shown to the user. */
public record ImportFailure(
        UUID importId,
        SourceType sourceType,
        String sourceName,
        String requestedBy,
        String reason,
        Instant startedAt,
        Instant finishedAt) {

    public ImportFailure {
        Objects.requireNonNull(importId, "importId");
        Objects.requireNonNull(sourceType, "sourceType");
        Objects.requireNonNull(sourceName, "sourceName");
        Objects.requireNonNull(requestedBy, "requestedBy");
        Objects.requireNonNull(reason, "reason");
        Objects.requireNonNull(startedAt, "startedAt");
        Objects.requireNonNull(finishedAt, "finishedAt");
    }
}
