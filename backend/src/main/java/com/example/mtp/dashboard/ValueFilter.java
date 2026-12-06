package com.example.mtp.dashboard;

import com.example.mtp.airquality.Metric;
import com.example.mtp.airquality.ValueRange;

import java.util.Objects;

/**
 * A condition on one variable's value, as numbers: a {@link LevelChoice} once the guide's limits are
 * applied. The readings query adds it to its WHERE clause.
 */
public sealed interface ValueFilter {

    ValueFilter NONE = new NoValueFilter();

    record NoValueFilter() implements ValueFilter {
    }

    /** Readings with a counted value of {@code metric} inside {@code range}. */
    record Within(Metric metric, ValueRange range) implements ValueFilter {

        public Within {
            Objects.requireNonNull(metric, "metric");
            Objects.requireNonNull(range, "range");
        }
    }
}
