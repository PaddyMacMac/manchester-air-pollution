package com.example.mtp.importing.infrastructure.csv;

import com.example.mtp.importing.application.InvalidCsvException;
import com.example.mtp.importing.domain.CsvColumn;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CommonsCsvTableReaderTest {

    private final CommonsCsvTableReader reader = new CommonsCsvTableReader();

    @Test
    void readsQuotedCommasAndWindowsLineEndings() {
        var csv = "guid,sensor_id,location_name\r\n"
                + "a,MCR-008,\"A6 Stockport Road, Levenshulme\"\r\n"
                + "b,MCR-007,Princess Road / Moss Side";

        var table = reader.read(csv);

        assertEquals(List.of("guid", "sensor_id", "location_name"), table.headers());
        assertEquals(2, table.rows().size());
        assertEquals(Optional.of("A6 Stockport Road, Levenshulme"), table.rows().get(0).value(CsvColumn.LOCATION_NAME));
        assertEquals(2, table.rows().get(0).lineNumber());
        assertEquals(3, table.rows().get(1).lineNumber());
    }

    @Test
    void ignoresAByteOrderMarkAndBlankLines() {
        var table = reader.read("﻿guid,sensor_id\n\nx,MCR-001\n\n");

        assertEquals(List.of("guid", "sensor_id"), table.headers());
        assertEquals(1, table.rows().size());
    }

    @Test
    void flagsLinesWithTheWrongNumberOfCells() {
        var table = reader.read("guid,sensor_id,status\nx,MCR-001\n");

        assertEquals(List.of("expected 3 values but found 2"), table.rows().getFirst().problems());
    }

    @Test
    void rejectsAnUnterminatedQuote() {
        var error = assertThrows(InvalidCsvException.class,
                () -> reader.read("guid,location_name\nx,\"Piccadilly Gardens\n"));

        assertTrue(error.getMessage().startsWith("The file is not valid CSV"), error.getMessage());
    }

    @Test
    void rejectsDuplicateHeaders() {
        assertThrows(InvalidCsvException.class, () -> reader.read("guid,guid\n1,2\n"));
    }
}
