package com.example.mtp.importing.domain;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * One data line of a CSV file before validation.
 *
 * @param lineNumber 1-based line in the file (the header is line 1)
 * @param values     cell values keyed by header; keys are stored lower-case
 * @param problems   structural problems found while reading the line, e.g. a wrong number of cells
 */
public record RawCsvRow(long lineNumber, Map<String, String> values, List<String> problems) {

    public RawCsvRow {
        if (lineNumber < 1) {
            throw new IllegalArgumentException("lineNumber must be positive but was " + lineNumber);
        }
        values = withLowerCaseKeys(values);
        problems = List.copyOf(problems);
    }

    public RawCsvRow(long lineNumber, Map<String, String> values) {
        this(lineNumber, values, List.of());
    }

    /** The trimmed cell value, or empty when the cell is missing or blank. */
    public Optional<String> value(CsvColumn column) {
        return Optional.ofNullable(values.get(column.key()))
                .map(String::strip)
                .filter(value -> !value.isEmpty());
    }

    private static Map<String, String> withLowerCaseKeys(Map<String, String> values) {
        var copy = new HashMap<String, String>();
        values.forEach((header, value) -> {
            if (header != null) {
                copy.put(CsvColumn.keyOf(header), value == null ? "" : value);
            }
        });
        return Map.copyOf(copy);
    }
}
