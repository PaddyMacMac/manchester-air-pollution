package com.example.mtp.importing.application;

import com.example.mtp.importing.ImportFailure;

/** Stores imports and their readings. */
public interface ImportBatchRepository {

    /**
     * Stores the batch record, its sensors and its readings in one transaction. Readings whose guid,
     * or whose sensor and timestamp, already exist are skipped and counted as duplicates.
     */
    StoreOutcome save(ImportBatch batch);

    /** Records an import that produced nothing, so it appears in the history. */
    void saveFailure(ImportFailure failure);
}
