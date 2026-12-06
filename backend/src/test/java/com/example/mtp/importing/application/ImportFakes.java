package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportFailure;
import com.example.mtp.importing.domain.RawCsvRow;

import java.net.URI;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** In-memory stand-ins for the import ports. */
final class ImportFakes {

    private ImportFakes() {
    }

    /** Splits on commas and line breaks; enough for test data without quoted cells. */
    static final class NaiveCsvReader implements CsvTableReader {

        @Override
        public CsvTable read(String content) {
            var lines = content.strip().split("\\R");
            var headers = List.of(lines[0].split(","));
            var rows = new ArrayList<RawCsvRow>();
            for (var index = 1; index < lines.length; index++) {
                var cells = lines[index].split(",", -1);
                var values = new HashMap<String, String>();
                for (var column = 0; column < headers.size() && column < cells.length; column++) {
                    values.put(headers.get(column), cells[column]);
                }
                rows.add(new RawCsvRow(index + 1L, values));
            }
            return new CsvTable(headers, rows);
        }
    }

    /** Serves canned bodies; any other URL is unreachable. */
    static final class CannedFetcher implements RemoteCsvFetcher {

        private final Map<URI, String> bodies = new HashMap<>();

        CannedFetcher serve(String url, String body) {
            bodies.put(URI.create(url), body);
            return this;
        }

        @Override
        public String fetch(URI url) {
            var body = bodies.get(url);
            if (body == null) {
                throw new SourceUnavailableException("The server returned HTTP 404 for " + url);
            }
            return body;
        }
    }

    /** Remembers what was saved and treats readings with known guids as duplicates. */
    static final class RecordingRepository implements ImportBatchRepository {

        final List<ImportBatch> batches = new ArrayList<>();
        final List<ImportFailure> failures = new ArrayList<>();
        private final Set<UUID> existing = new HashSet<>();

        RecordingRepository alreadyContaining(String... readingIds) {
            Arrays.stream(readingIds).map(UUID::fromString).forEach(existing::add);
            return this;
        }

        @Override
        public StoreOutcome save(ImportBatch batch) {
            batches.add(batch);
            var duplicates = (int) batch.readings().stream()
                    .filter(reading -> !existing.add(reading.readingId()))
                    .count();
            return new StoreOutcome(batch.readings().size() - duplicates, duplicates);
        }

        @Override
        public void saveFailure(ImportFailure failure) {
            failures.add(failure);
        }
    }
}
