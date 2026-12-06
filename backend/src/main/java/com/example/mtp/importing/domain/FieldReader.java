package com.example.mtp.importing.domain;

import java.math.BigDecimal;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;

/**
 * Reads typed values from one {@link RawCsvRow}, collecting every problem instead of stopping
 * at the first, so a rejected line reports all of its errors at once.
 * Each method returns {@code null} when the value is unusable; the caller checks {@link #hasErrors()}.
 */
final class FieldReader {

    private final RawCsvRow row;
    private final List<String> errors;

    FieldReader(RawCsvRow row) {
        this.row = row;
        this.errors = new ArrayList<>(row.problems());
    }

    boolean hasErrors() {
        return !errors.isEmpty();
    }

    List<String> errors() {
        return List.copyOf(errors);
    }

    Optional<String> optional(CsvColumn column) {
        return row.value(column);
    }

    String text(CsvColumn column, int maxLength) {
        var value = required(column);
        if (value.isPresent() && value.get().length() > maxLength) {
            reject(column, "must be at most " + maxLength + " characters");
            return null;
        }
        return value.orElse(null);
    }

    UUID uuid(CsvColumn column) {
        return parse(column, UUID::fromString, "is not a valid UUID");
    }

    Instant timestamp(CsvColumn column) {
        return parse(column, FieldReader::parseInstant,
                "is not an ISO-8601 timestamp with a time zone, e.g. 2026-12-02T06:06:05Z");
    }

    BigDecimal decimal(CsvColumn column, Bounds bounds) {
        var value = parse(column, BigDecimal::new, "is not a number");
        if (value == null) {
            return null;
        }
        var violation = bounds.violation(value);
        violation.ifPresent(message -> reject(column, message));
        return violation.isPresent() ? null : value;
    }

    Integer wholeNumber(CsvColumn column, Bounds bounds) {
        var value = decimal(column, bounds);
        if (value == null) {
            return null;
        }
        try {
            return value.intValueExact();
        } catch (ArithmeticException _) {
            reject(column, value.toPlainString() + " is not a whole number");
            return null;
        }
    }

    <T> T code(CsvColumn column, Function<String, Optional<T>> lookup, String expected) {
        var raw = required(column);
        if (raw.isEmpty()) {
            return null;
        }
        var value = lookup.apply(raw.get());
        if (value.isEmpty()) {
            reject(column, "'" + raw.get() + "' is not recognised; expected " + expected);
        }
        return value.orElse(null);
    }

    private <T> T parse(CsvColumn column, Function<String, T> parser, String problem) {
        var raw = required(column);
        if (raw.isEmpty()) {
            return null;
        }
        try {
            return parser.apply(raw.get());
        } catch (IllegalArgumentException | DateTimeException _) {
            reject(column, "'" + raw.get() + "' " + problem);
            return null;
        }
    }

    private Optional<String> required(CsvColumn column) {
        var value = row.value(column);
        if (value.isEmpty()) {
            reject(column, "value is missing");
        }
        return value;
    }

    private void reject(CsvColumn column, String message) {
        errors.add(column.header() + ": " + message);
    }

    private static Instant parseInstant(String value) {
        try {
            return Instant.parse(value);
        } catch (DateTimeException _) {
            return OffsetDateTime.parse(value).toInstant();
        }
    }
}
