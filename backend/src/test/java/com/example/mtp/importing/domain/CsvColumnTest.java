package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Pollutant;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CsvColumnTest {

    private static final List<String> EXPORT_HEADER = Arrays.stream(CsvColumn.values())
            .filter(CsvColumn::required)
            .map(CsvColumn::header)
            .toList();

    @Test
    void acceptsTheExportHeaderWithoutTheOptionalQcFlag() {
        assertTrue(CsvColumn.missingRequired(EXPORT_HEADER).isEmpty());
    }

    @Test
    void ignoresCaseAndSurroundingSpaces() {
        var shouted = EXPORT_HEADER.stream().map(header -> "  " + header.toUpperCase() + " ").toList();

        assertTrue(CsvColumn.missingRequired(shouted).isEmpty());
    }

    @Test
    void listsMissingColumnsInFileOrder() {
        var header = EXPORT_HEADER.stream()
                .filter(name -> !name.equals("guid") && !name.equals("NO2_ugm3"))
                .toList();

        assertEquals(List.of("guid", "NO2_ugm3"), CsvColumn.missingRequired(header));
    }

    @Test
    void mapsEveryPollutantToItsColumn() {
        for (var pollutant : Pollutant.values()) {
            assertTrue(CsvColumn.of(pollutant).header().toUpperCase().startsWith(pollutant.name()),
                    () -> pollutant + " maps to " + CsvColumn.of(pollutant));
        }
    }
}
