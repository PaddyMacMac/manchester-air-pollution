package com.example.mtp.importing;

/** Overall result of an import, as stored in {@code import_batches.status}. */
public enum ImportStatus {
    /** Every line was valid. Some may still have been skipped as duplicates. */
    SUCCEEDED,
    /** Valid lines were stored; at least one line was rejected. */
    COMPLETED_WITH_ERRORS,
    /** Nothing could be read: unreachable URL, not CSV, or missing columns. */
    FAILED
}
