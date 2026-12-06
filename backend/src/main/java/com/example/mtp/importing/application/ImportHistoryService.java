package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportHistoryUseCase;
import com.example.mtp.importing.ImportSummary;
import lombok.RequiredArgsConstructor;

import java.util.List;

@RequiredArgsConstructor
public final class ImportHistoryService implements ImportHistoryUseCase {

    private final ImportHistoryQueries queries;

    @Override
    public List<ImportSummary> recentImports(int limit) {
        return queries.findRecent(Math.clamp(limit, 1, MAX_LIMIT));
    }

    @Override
    public boolean hasReadings() {
        return queries.hasReadings();
    }
}
