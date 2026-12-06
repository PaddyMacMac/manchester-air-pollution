package com.example.mtp.importing.application;

import com.example.mtp.airquality.Reading;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.SourceType;
import lombok.Builder;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Everything one import stores atomically: the batch record and its valid readings. */
@Builder
public record ImportBatch(
        UUID importId,
        SourceType sourceType,
        String sourceName,
        String requestedBy,
        ImportStatus status,
        int rowsRead,
        int rowsRejected,
        Instant startedAt,
        Instant finishedAt,
        List<Reading> readings) {

    public ImportBatch {
        Objects.requireNonNull(importId, "importId");
        Objects.requireNonNull(sourceType, "sourceType");
        Objects.requireNonNull(sourceName, "sourceName");
        Objects.requireNonNull(requestedBy, "requestedBy");
        Objects.requireNonNull(status, "status");
        Objects.requireNonNull(startedAt, "startedAt");
        Objects.requireNonNull(finishedAt, "finishedAt");
        readings = readings == null ? List.of() : List.copyOf(readings);
    }
}
