package com.example.mtp.importing;

import java.util.List;

/** Past imports, newest first. */
public interface ImportHistoryUseCase {

    int MAX_LIMIT = 100;

    List<ImportSummary> recentImports(int limit);

    boolean hasReadings();
}
