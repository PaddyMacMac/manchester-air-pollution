package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportCommand;
import com.example.mtp.importing.ImportResult;
import com.example.mtp.importing.ImportSource;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.ReadingsImported;
import com.example.mtp.importing.RowError;
import com.example.mtp.importing.SourceType;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ImportReadingsServiceTest {

    private static final UUID IMPORT_ID = UUID.fromString("00000000-0000-0000-0000-000000000042");
    private static final Instant NOW = Instant.parse("2026-12-05T12:00:00Z");
    private static final String GUID_A = "e27718c5-737d-4fb6-9113-76e038d77b9a";
    private static final String GUID_B = "2646eaf9-d5c0-444d-b735-262d41843b03";

    private final ImportFakes.RecordingRepository repository = new ImportFakes.RecordingRepository();
    private final ImportFakes.CannedFetcher fetcher = new ImportFakes.CannedFetcher();
    private final List<ReadingsImported> events = new ArrayList<>();

    @Test
    void announcesNewReadingsOnce() {
        var csv = CsvText.export()
                .line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z")
                .text();

        service(200).importCsv(upload(csv));
        service(200).importCsv(upload(csv));

        assertEquals(1, events.size(), "the second import stored only duplicates, so it announces nothing");
        var event = events.getFirst();
        assertEquals(IMPORT_ID, event.importId());
        assertEquals(1, event.rowsInserted());
        assertEquals(List.of("MCR-007"), event.sensorIds());
    }

    @Test
    void storesValidReadingsAndReportsWhatHappened() {
        var csv = CsvText.export()
                .line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z")
                .line(GUID_B, "MCR-007", "2026-12-02T07:18:40Z")
                .text();

        var report = assertInstanceOf(ImportResult.Completed.class, service(200).importCsv(upload(csv))).report();

        assertEquals(IMPORT_ID, report.importId());
        assertEquals(ImportStatus.SUCCEEDED, report.status());
        assertEquals(SourceType.FILE, report.sourceType());
        assertEquals("readings.csv", report.sourceName());
        assertEquals(2, report.rowsRead());
        assertEquals(2, report.rowsInserted());
        assertEquals(0, report.rowsDuplicate());
        assertEquals(0, report.rowsRejected());
        assertEquals(List.of("MCR-007"), report.sensorIds());
        assertEquals(Instant.parse("2026-12-02T06:09:00Z"), report.firstReadingAt());
        assertEquals(Instant.parse("2026-12-02T07:18:40Z"), report.lastReadingAt());
        assertEquals(1, repository.batches.size());
        assertEquals(2, repository.batches.getFirst().readings().size());
    }

    @Test
    void storesTheValidLinesAndReportsTheRejectedOnes() {
        var csv = CsvText.export()
                .line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z")
                .line(GUID_B, "MCR-007", "2026-12-02T07:18:40Z", "humidity_pct", "187.6")
                .text();

        var report = assertInstanceOf(ImportResult.Completed.class, service(200).importCsv(upload(csv))).report();

        assertEquals(ImportStatus.COMPLETED_WITH_ERRORS, report.status());
        assertEquals(1, report.rowsInserted());
        assertEquals(1, report.rowsRejected());
        assertEquals(List.of(new RowError(3, List.of("humidity_pct: 187.6 is outside the allowed range 0 to 100"))),
                report.errors());
        assertFalse(report.errorsTruncated());
    }

    @Test
    void countsReadingsAlreadyInTheDatabaseAsDuplicates() {
        repository.alreadyContaining(GUID_A);
        var csv = CsvText.export()
                .line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z")
                .line(GUID_B, "MCR-007", "2026-12-02T07:18:40Z")
                .text();

        var report = assertInstanceOf(ImportResult.Completed.class, service(200).importCsv(upload(csv))).report();

        assertEquals(ImportStatus.SUCCEEDED, report.status());
        assertEquals(1, report.rowsInserted());
        assertEquals(1, report.rowsDuplicate());
    }

    @Test
    void listsOnlyAsManyErrorsAsConfigured() {
        var csv = CsvText.export()
                .line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z", "wind_dir", "UP")
                .line(GUID_B, "MCR-007", "2026-12-02T07:18:40Z", "wind_dir", "DOWN")
                .text();

        var report = assertInstanceOf(ImportResult.Completed.class, service(1).importCsv(upload(csv))).report();

        assertEquals(2, report.rowsRejected());
        assertEquals(1, report.errors().size());
        assertTrue(report.errorsTruncated());
        assertEquals(0, report.rowsInserted());
    }

    @Test
    void failsWhenRequiredColumnsAreMissing() {
        var csv = CsvText.withHeaders("sensor_id", "time_stamp").text() + "MCR-001,2026-12-02T06:18:20Z\n";

        var failure = assertInstanceOf(ImportResult.Failed.class, service(200).importCsv(upload(csv))).failure();

        assertTrue(failure.reason().startsWith("The file is missing required columns: guid, location_name, lat, long"),
                failure.reason());
        assertEquals(List.of(failure), repository.failures);
        assertTrue(repository.batches.isEmpty());
    }

    @Test
    void failsWhenTheFileHasNoDataRows() {
        var failure = assertInstanceOf(ImportResult.Failed.class,
                service(200).importCsv(upload(CsvText.export().text()))).failure();

        assertEquals("The file has a header row but no data rows.", failure.reason());
    }

    @Test
    void downloadsCsvFromAUrl() {
        var url = "https://data.example.org/aqmesh-vivacity.csv";
        fetcher.serve(url, CsvText.export().line(GUID_A, "MCR-007", "2026-12-02T06:09:00Z").text());

        var command = new ImportCommand(new ImportSource.RemoteUrl(URI.create(url)), "analyst");
        var report = assertInstanceOf(ImportResult.Completed.class, service(200).importCsv(command)).report();

        assertEquals(SourceType.URL, report.sourceType());
        assertEquals(url, report.sourceName());
        assertEquals(1, report.rowsInserted());
    }

    @Test
    void failsWhenTheUrlCannotBeDownloaded() {
        var command = new ImportCommand(new ImportSource.RemoteUrl(URI.create("https://data.example.org/missing.csv")), "analyst");

        var failure = assertInstanceOf(ImportResult.Failed.class, service(200).importCsv(command)).failure();

        assertEquals("The server returned HTTP 404 for https://data.example.org/missing.csv", failure.reason());
        assertEquals(SourceType.URL, failure.sourceType());
        assertEquals(1, repository.failures.size());
    }

    private ImportReadingsService service(int maxReportedErrors) {
        return new ImportReadingsService(
                new ImportFakes.NaiveCsvReader(),
                fetcher,
                repository,
                events::add,
                Clock.fixed(NOW, ZoneOffset.UTC),
                () -> IMPORT_ID,
                maxReportedErrors);
    }

    private static ImportCommand upload(String csv) {
        return new ImportCommand(new ImportSource.UploadedFile("readings.csv", csv), "analyst");
    }
}
