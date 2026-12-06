package com.example.mtp.importing;

import java.util.Objects;

/** Either the file was read (possibly with rejected lines) or nothing could be imported. */
public sealed interface ImportResult permits ImportResult.Completed, ImportResult.Failed {

    record Completed(ImportReport report) implements ImportResult {
        public Completed {
            Objects.requireNonNull(report, "report");
        }
    }

    record Failed(ImportFailure failure) implements ImportResult {
        public Failed {
            Objects.requireNonNull(failure, "failure");
        }
    }
}
