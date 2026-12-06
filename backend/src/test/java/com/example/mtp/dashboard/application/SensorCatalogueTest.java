package com.example.mtp.dashboard.application;

import com.example.mtp.dashboard.SensorSummary;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;

class SensorCatalogueTest {

    private final AtomicInteger loads = new AtomicInteger();
    private final SensorCatalogue catalogue = new SensorCatalogue(() -> {
        loads.incrementAndGet();
        return List.<SensorSummary>of();
    });

    @Test
    void loadsOnceUntilInvalidated() {
        var first = catalogue.sensors();
        assertSame(first, catalogue.sensors());
        assertEquals(1, loads.get());

        catalogue.invalidate();
        catalogue.sensors();
        catalogue.sensors();

        assertEquals(2, loads.get());
    }
}
