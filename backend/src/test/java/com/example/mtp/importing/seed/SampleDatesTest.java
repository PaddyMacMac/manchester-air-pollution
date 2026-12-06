package com.example.mtp.importing.seed;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SampleDatesTest {

    private static final Pattern STAMP = Pattern.compile("\\b\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z\\b");

    private static String sampleMonth() throws IOException {
        try (var in = SampleDatesTest.class.getResourceAsStream(
                "/sample-data/aqmesh_vivacity_manchester_2026-11-03_to_2026-12-02_cleaned.csv")) {
            return new String(Objects.requireNonNull(in, "sample month").readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static List<String> stamps(String csv) {
        return STAMP.matcher(csv).results().map(MatchResult::group).toList();
    }

    @Test
    void movesTheMonthByWholeDaysSoTheNewestReadingIsFromTheLast24Hours() throws IOException {
        var moved = SampleDates.endingBy(sampleMonth(), Instant.parse("2026-12-06T09:00:00Z"));
        var stamps = stamps(moved);

        assertEquals(7120, stamps.size());
        assertEquals("2026-12-05T21:10:59Z", stamps.stream().max(Comparator.naturalOrder()).orElseThrow());
        assertEquals("2026-11-06T00:02:02Z", stamps.stream().min(Comparator.naturalOrder()).orElseThrow());
    }

    @Test
    void changesNothingButTheTimestamps() throws IOException {
        var month = sampleMonth();
        var moved = SampleDates.endingBy(month, Instant.parse("2026-12-06T09:00:00Z"));

        assertEquals(STAMP.matcher(month).replaceAll("T"), STAMP.matcher(moved).replaceAll("T"));
    }

    @Test
    void neverPutsAReadingInTheFuture() throws IOException {
        // 21:10 has not come yet at 20:00, so the newest reading lands on the day before.
        assertTrue(SampleDates.endingBy(sampleMonth(), Instant.parse("2026-12-06T20:00:00Z")).contains("2026-12-05T21:10:59Z"));
    }

    @Test
    void leavesDataThatAlreadyEndsInTheLast24HoursAlone() throws IOException {
        var month = sampleMonth();
        assertEquals(month, SampleDates.endingBy(month, Instant.parse("2026-12-02T22:00:00Z")));
    }

    @Test
    void movesDataBackWhenTheClockIsEarlier() throws IOException {
        assertTrue(SampleDates.endingBy(sampleMonth(), Instant.parse("2026-11-20T23:00:00Z")).contains("2026-11-20T21:10:59Z"));
    }
}
