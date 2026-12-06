package com.example.mtp.importing.web;

import com.example.mtp.shared.InvalidRequestException;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CsvUploadsTest {

    @Test
    void readsTheFileAsUtf8AndKeepsOnlyItsName() {
        var file = new MockMultipartFile("file", "C:\\exports\\readings.csv", "text/csv",
                "location_name\nPiccadilly Gardens – north\n".getBytes(StandardCharsets.UTF_8));

        var source = CsvUploads.toSource(file);

        assertEquals("readings.csv", source.fileName());
        assertEquals("location_name\nPiccadilly Gardens – north\n", source.content());
    }

    @Test
    void rejectsEmptyFiles() {
        var file = new MockMultipartFile("file", "readings.csv", "text/csv", new byte[0]);

        var error = assertThrows(InvalidRequestException.class, () -> CsvUploads.toSource(file));

        assertEquals("Choose a CSV file that is not empty.", error.getMessage());
    }

    @Test
    void rejectsFilesThatAreNotCsv() {
        var file = new MockMultipartFile("file", "readings.xlsx", "application/octet-stream", new byte[]{1, 2, 3});

        assertThrows(InvalidRequestException.class, () -> CsvUploads.toSource(file));
    }
}
