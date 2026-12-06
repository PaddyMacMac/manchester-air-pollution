package com.example.mtp.dashboard.web;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FilterParamsTest {

    @Test
    void includesFlaggedAndZeroFilledValuesUnlessToldNotTo() {
        var filter = new FilterParams(null, null, null, null, null).toFilter();

        assertTrue(filter.includeFlagged());
        assertTrue(filter.includeZeroFilled());
        assertTrue(filter.allSensors());
    }

    @Test
    void honoursExplicitFalseFlags() {
        var filter = new FilterParams(null, null, null, false, false).toFilter();

        assertFalse(filter.includeFlagged());
        assertFalse(filter.includeZeroFilled());
    }

    @Test
    void trimsSensorIdsAndDropsBlanks() {
        var ids = Arrays.asList(" MCR-001 ", "", null, "MCR-002");

        var filter = new FilterParams(null, null, ids, null, null).toFilter();

        assertEquals(Set.of("MCR-001", "MCR-002"), filter.sensorIds());
    }

    @Test
    void passesTheTimeWindowThrough() {
        var from = Instant.parse("2026-12-02T06:00:00Z");
        var to = Instant.parse("2026-12-02T09:00:00Z");

        var filter = new FilterParams(from, to, List.of(), true, true).toFilter();

        assertEquals(from, filter.from());
        assertEquals(to, filter.to());
    }
}
