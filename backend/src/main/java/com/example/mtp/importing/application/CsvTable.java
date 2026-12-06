package com.example.mtp.importing.application;

import com.example.mtp.importing.domain.RawCsvRow;

import java.util.List;

/** A parsed CSV document: its header row and its data lines, not yet validated. */
public record CsvTable(List<String> headers, List<RawCsvRow> rows) {

    public CsvTable {
        headers = List.copyOf(headers);
        rows = List.copyOf(rows);
    }
}
