package com.example.mtp.dashboard;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ReadingFilterTest {

    private static final Instant MORNING = Instant.parse("2026-12-02T06:00:00Z");
    private static final Instant EVENING = Instant.parse("2026-12-02T21:00:00Z");

    @Test
    void rejectsAStartAfterTheEnd() {
        var error = assertThrows(InvalidQueryException.class,
                () -> new ReadingFilter(EVENING, MORNING, Set.of(), true, true));

        assertTrue(error.getMessage().startsWith("'from'"));
    }

    @Test
    void treatsMissingSensorsAsAllSensors() {
        var filter = new ReadingFilter(MORNING, EVENING, null, true, true);

        assertTrue(filter.allSensors());
    }

    @Test
    void copiesTheSensorSetSoLaterChangesDoNotLeakIn() {
        var sensors = new HashSet<>(List.of("MCR-001"));
        var filter = new ReadingFilter(null, null, sensors, false, false);

        sensors.add("MCR-002");

        assertEquals(Set.of("MCR-001"), filter.sensorIds());
    }

    @Test
    void countsPagesRoundingUp() {
        var page = PageResult.of(List.of("a"), new PageRequest(0, 25), 101);

        assertEquals(5, page.totalPages());
    }

    @Test
    void rejectsOversizedPages() {
        assertThrows(InvalidQueryException.class, () -> new PageRequest(0, PageRequest.MAX_SIZE + 1));
    }
}
