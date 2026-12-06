package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportHistoryUseCase;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.ImportSummary;
import com.example.mtp.importing.SourceType;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Listing past imports. */
class ImportHistoryServiceTest {

    @Test
    void clampsTheHistoryLimitToOneToOneHundred() {
        var queries = new RecordingHistory();
        var history = new ImportHistoryService(queries);

        history.recentImports(0);
        history.recentImports(20);
        history.recentImports(5_000);

        assertEquals(List.of(1, 20, ImportHistoryUseCase.MAX_LIMIT), queries.limits);
        assertTrue(history.hasReadings());
    }

    private static final class RecordingHistory implements ImportHistoryQueries {

        final List<Integer> limits = new ArrayList<>();

        @Override
        public List<ImportSummary> findRecent(int limit) {
            limits.add(limit);
            return List.of(new ImportSummary(UUID.randomUUID(), SourceType.FILE, "sample.csv", "admin",
                    ImportStatus.SUCCEEDED, 100, 100, 0, 0, null, Instant.EPOCH, Instant.EPOCH));
        }

        @Override
        public boolean hasReadings() {
            return true;
        }
    }
}
