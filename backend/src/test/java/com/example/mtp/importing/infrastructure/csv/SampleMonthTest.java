package com.example.mtp.importing.infrastructure.csv;

import com.example.mtp.airquality.Reading;
import com.example.mtp.importing.domain.BatchScreen;
import com.example.mtp.importing.domain.ReadingRowMapper;
import com.example.mtp.importing.domain.RowResult;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * The bundled month of readings (data/README.md) passes
 * the importer's real reading, mapping and screening rules: every line becomes a reading.
 */
class SampleMonthTest {

    private static final String MONTH = "/sample-data/aqmesh_vivacity_manchester_2026-11-03_to_2026-12-02_cleaned.csv";

    @Test
    void everyLineOfTheMonthIsAccepted() throws IOException {
        String csv;
        try (var stream = Objects.requireNonNull(SampleMonthTest.class.getResourceAsStream(MONTH), MONTH)) {
            csv = new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }
        var table = new CommonsCsvTableReader().read(csv);
        var mapper = new ReadingRowMapper();
        var results = new BatchScreen().screen(table.rows().stream().map(mapper::map).toList());

        var rejected = results.stream().filter(RowResult.Rejected.class::isInstance).toList();
        assertEquals(List.of(), rejected);
        var readings = results.stream().map(result -> ((RowResult.Accepted) result).reading()).toList();
        assertEquals(7120, readings.size());
        assertEquals(10, readings.stream().map(reading -> reading.sensor().sensorId()).distinct().count());
        assertEquals(Instant.parse("2026-11-03T00:02:02Z"),
                readings.stream().map(Reading::timestamp).min(Comparator.naturalOrder()).orElseThrow());
        assertEquals(Instant.parse("2026-12-02T21:10:59Z"),
                readings.stream().map(Reading::timestamp).max(Comparator.naturalOrder()).orElseThrow());
        // Ozone placeholders, stored as zero-filled 0.0.
        assertEquals(227, readings.stream().mapToLong(Reading::zeroFilledCount).sum());
    }
}
