package com.example.mtp.importing.application;

import com.example.mtp.airquality.Reading;
import com.example.mtp.importing.ImportCommand;
import com.example.mtp.importing.ImportFailure;
import com.example.mtp.importing.ImportReadingsUseCase;
import com.example.mtp.importing.ImportReport;
import com.example.mtp.importing.ImportResult;
import com.example.mtp.importing.ImportSource;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.ReadingsImported;
import com.example.mtp.importing.RowError;
import com.example.mtp.importing.domain.BatchScreen;
import com.example.mtp.importing.domain.CsvColumn;
import com.example.mtp.importing.domain.ReadingRowMapper;
import com.example.mtp.importing.domain.RowResult;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Reads a CSV, validates every line, stores the valid readings and reports the rest.
 * A file that cannot be read at all is recorded as a failed import. When new readings were stored,
 * a {@link ReadingsImported} event goes out through the {@link ImportEvents} port.
 */
public final class ImportReadingsService implements ImportReadingsUseCase {

    private final CsvTableReader csvTableReader;
    private final RemoteCsvFetcher remoteCsvFetcher;
    private final ImportBatchRepository importBatches;
    private final ImportEvents events;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;
    private final int maxReportedErrors;

    private final ReadingRowMapper rowMapper = new ReadingRowMapper();
    private final BatchScreen batchScreen = new BatchScreen();

    public ImportReadingsService(CsvTableReader csvTableReader, RemoteCsvFetcher remoteCsvFetcher,
                                 ImportBatchRepository importBatches, ImportEvents events, Clock clock,
                                 Supplier<UUID> idGenerator, int maxReportedErrors) {
        this.csvTableReader = Objects.requireNonNull(csvTableReader, "csvTableReader");
        this.remoteCsvFetcher = Objects.requireNonNull(remoteCsvFetcher, "remoteCsvFetcher");
        this.importBatches = Objects.requireNonNull(importBatches, "importBatches");
        this.events = Objects.requireNonNull(events, "events");
        this.clock = Objects.requireNonNull(clock, "clock");
        this.idGenerator = Objects.requireNonNull(idGenerator, "idGenerator");
        this.maxReportedErrors = maxReportedErrors;
    }

    /** Without events: for tests and tools that only need the import itself. */
    public ImportReadingsService(CsvTableReader csvTableReader, RemoteCsvFetcher remoteCsvFetcher,
                                 ImportBatchRepository importBatches, Clock clock,
                                 Supplier<UUID> idGenerator, int maxReportedErrors) {
        this(csvTableReader, remoteCsvFetcher, importBatches, ImportEvents.none(), clock, idGenerator, maxReportedErrors);
    }

    @Override
    public ImportResult importCsv(ImportCommand command) {
        var importId = idGenerator.get();
        var startedAt = clock.instant();
        try {
            var table = csvTableReader.read(contentOf(command.source()));
            var missing = CsvColumn.missingRequired(table.headers());
            if (!missing.isEmpty()) {
                return fail(importId, command, startedAt,
                        "The file is missing required columns: " + String.join(", ", missing) + ".");
            }
            if (table.rows().isEmpty()) {
                return fail(importId, command, startedAt, "The file has a header row but no data rows.");
            }
            return store(importId, command, startedAt, table);
        } catch (SourceUnavailableException | InvalidCsvException e) {
            return fail(importId, command, startedAt,
                    Objects.requireNonNullElse(e.getMessage(), "The file could not be read."));
        }
    }

    private String contentOf(ImportSource source) {
        return switch (source) {
            case ImportSource.UploadedFile file -> file.content();
            case ImportSource.RemoteUrl remote -> remoteCsvFetcher.fetch(remote.url());
        };
    }

    private ImportResult store(UUID importId, ImportCommand command, Instant startedAt, CsvTable table) {
        var results = batchScreen.screen(table.rows().stream().map(rowMapper::map).toList());
        var readings = results.stream()
                .<Reading>mapMulti((result, accepted) -> {
                    if (result instanceof RowResult.Accepted(var _, var reading)) {
                        accepted.accept(reading);
                    }
                })
                .toList();
        var rejected = results.stream()
                .<RowResult.Rejected>mapMulti((result, rejectedRows) -> {
                    if (result instanceof RowResult.Rejected row) {
                        rejectedRows.accept(row);
                    }
                })
                .toList();

        var batch = ImportBatch.builder()
                .importId(importId)
                .sourceType(command.source().type())
                .sourceName(command.source().displayName())
                .requestedBy(command.requestedBy())
                .status(rejected.isEmpty() ? ImportStatus.SUCCEEDED : ImportStatus.COMPLETED_WITH_ERRORS)
                .rowsRead(results.size())
                .rowsRejected(rejected.size())
                .startedAt(startedAt)
                .finishedAt(clock.instant())
                .readings(readings)
                .build();

        var outcome = importBatches.save(batch);
        var report = report(batch, outcome, rejected);
        ReadingsImported.of(report).ifPresent(events::readingsImported);
        return new ImportResult.Completed(report);
    }

    private ImportReport report(ImportBatch batch, StoreOutcome outcome, List<RowResult.Rejected> rejected) {
        var readings = batch.readings();
        return ImportReport.builder()
                .importId(batch.importId())
                .sourceType(batch.sourceType())
                .sourceName(batch.sourceName())
                .requestedBy(batch.requestedBy())
                .status(batch.status())
                .rowsRead(batch.rowsRead())
                .rowsInserted(outcome.inserted())
                .rowsDuplicate(outcome.duplicates())
                .rowsRejected(rejected.size())
                .errors(rejected.stream()
                        .limit(maxReportedErrors)
                        .map(row -> new RowError(row.lineNumber(), row.errors()))
                        .toList())
                .errorsTruncated(rejected.size() > maxReportedErrors)
                .sensorIds(readings.stream().map(reading -> reading.sensor().sensorId()).distinct().sorted().toList())
                .firstReadingAt(readings.stream().map(Reading::timestamp).min(Comparator.naturalOrder()).orElse(null))
                .lastReadingAt(readings.stream().map(Reading::timestamp).max(Comparator.naturalOrder()).orElse(null))
                .startedAt(batch.startedAt())
                .finishedAt(batch.finishedAt())
                .build();
    }

    private ImportResult fail(UUID importId, ImportCommand command, Instant startedAt, String reason) {
        var source = command.source();
        var failure = new ImportFailure(importId, source.type(), source.displayName(), command.requestedBy(),
                reason, startedAt, clock.instant());
        importBatches.saveFailure(failure);
        return new ImportResult.Failed(failure);
    }
}
