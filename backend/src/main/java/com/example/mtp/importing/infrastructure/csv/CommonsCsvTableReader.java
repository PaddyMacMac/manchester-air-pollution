package com.example.mtp.importing.infrastructure.csv;

import com.example.mtp.importing.application.CsvTable;
import com.example.mtp.importing.application.CsvTableReader;
import com.example.mtp.importing.application.InvalidCsvException;
import com.example.mtp.importing.domain.RawCsvRow;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.apache.commons.csv.DuplicateHeaderMode;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;

/**
 * RFC 4180 CSV via Apache Commons CSV: quoted commas, CRLF or LF line endings and a UTF-8 byte-order
 * mark are all accepted. Lines with the wrong number of cells are passed on with a problem attached,
 * so they are reported rather than silently misread.
 */
@Component
public class CommonsCsvTableReader implements CsvTableReader {

    private static final char BYTE_ORDER_MARK = '﻿';

    private static final CSVFormat FORMAT = CSVFormat.RFC4180.builder()
            .setHeader()
            .setSkipHeaderRecord(true)
            .setIgnoreEmptyLines(true)
            .setTrim(true)
            .setDuplicateHeaderMode(DuplicateHeaderMode.DISALLOW)
            .get();

    @Override
    public CsvTable read(String content) {
        try (var parser = CSVParser.parse(withoutByteOrderMark(content), FORMAT)) {
            var headers = parser.getHeaderNames();
            var rows = new ArrayList<RawCsvRow>();
            for (var csvRecord : parser) {
                rows.add(toRow(csvRecord, headers.size()));
            }
            return new CsvTable(headers, rows);
        } catch (IOException | UncheckedIOException | IllegalArgumentException | IllegalStateException e) {
            throw new InvalidCsvException("The file is not valid CSV: " + e.getMessage(), e);
        }
    }

    private static RawCsvRow toRow(CSVRecord csvRecord, int expectedCells) {
        // Record numbers start at 1 for the first data line; the header is line 1 of the file.
        var lineNumber = csvRecord.getRecordNumber() + 1;
        var problems = csvRecord.size() == expectedCells
                ? List.<String>of()
                : List.of("expected " + expectedCells + " values but found " + csvRecord.size());
        return new RawCsvRow(lineNumber, csvRecord.toMap(), problems);
    }

    private static String withoutByteOrderMark(String content) {
        return !content.isEmpty() && content.charAt(0) == BYTE_ORDER_MARK ? content.substring(1) : content;
    }
}
