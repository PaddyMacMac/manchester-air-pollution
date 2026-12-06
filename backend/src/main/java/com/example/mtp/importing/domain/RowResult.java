package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Reading;

import java.util.List;
import java.util.Objects;

/** Outcome of validating one CSV line: either a reading or the reasons it was rejected. */
public sealed interface RowResult permits RowResult.Accepted, RowResult.Rejected {

    long lineNumber();

    record Accepted(long lineNumber, Reading reading) implements RowResult {
        public Accepted {
            Objects.requireNonNull(reading, "reading");
        }
    }

    record Rejected(long lineNumber, List<String> errors) implements RowResult {
        public Rejected {
            errors = List.copyOf(errors);
            if (errors.isEmpty()) {
                throw new IllegalArgumentException("a rejected row needs at least one error");
            }
        }
    }
}
