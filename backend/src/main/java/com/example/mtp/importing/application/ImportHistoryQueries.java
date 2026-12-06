package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportSummary;

import java.util.List;

/** Read side of the import history. */
public interface ImportHistoryQueries {

    List<ImportSummary> findRecent(int limit);

    boolean hasReadings();
}
