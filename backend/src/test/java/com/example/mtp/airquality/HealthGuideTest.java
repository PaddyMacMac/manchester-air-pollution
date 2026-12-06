package com.example.mtp.airquality;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HealthGuideTest {

    @Test
    void gradesNitrogenDioxideAgainstTheWhoGuidelineAndInterimTarget() {
        var limits = HealthGuide.WHO_2021.limitsFor(Metric.NO2).orElseThrow();

        assertEquals(HealthBand.SAFE, limits.classify(25.0));
        assertEquals(HealthBand.WARNING, limits.classify(25.1));
        assertEquals(HealthBand.WARNING, limits.classify(50.0));
        assertEquals(HealthBand.HIGH, limits.classify(50.1));
        assertEquals("24-hour mean", limits.averaging());
    }

    @Test
    void gradesAgainstTheDaqiLowModerateAndHighBands() {
        var limits = HealthGuide.UK_DAQI.limitsFor(Metric.PM2_5).orElseThrow();

        assertEquals(HealthBand.SAFE, limits.classify(35));
        assertEquals(HealthBand.WARNING, limits.classify(36));
        assertEquals(HealthBand.WARNING, limits.classify(53));
        assertEquals(HealthBand.HIGH, limits.classify(54));
        assertEquals(HealthBand.HIGH, limits.classify(400));
    }

    @Test
    void leavesVariablesWithoutHealthLimitsUngraded() {
        for (var metric : List.of(Metric.TEMPERATURE, Metric.VEHICLE_COUNT, Metric.NOX, Metric.CO2, Metric.BATTERY)) {
            assertEquals(Optional.empty(), HealthGuide.WHO_2021.limitsFor(metric), metric.name());
        }
        assertEquals(Optional.empty(), HealthGuide.UK_DAQI.limitsFor(Metric.CO));
    }

    @Test
    void listsGradedMetricsInMetricOrder() {
        assertEquals(List.of(Metric.O3, Metric.NO2, Metric.CO, Metric.PM2_5, Metric.PM10),
                List.copyOf(HealthGuide.WHO_2021.limits().keySet()));
        assertThrows(UnsupportedOperationException.class, () -> HealthGuide.WHO_2021.limits().remove(Metric.NO2));
    }

    @Test
    void readsGuideCodesLeniently() {
        assertEquals(Optional.of(HealthGuide.UK_DAQI), HealthGuide.fromCode("uk-daqi"));
        assertEquals(Optional.of(HealthGuide.WHO_2021), HealthGuide.fromCode(" who_2021 "));
        assertTrue(HealthGuide.fromCode("epa").isEmpty());
    }

    @Test
    void rejectsLimitsThatCannotBeOrdered() {
        assertThrows(IllegalArgumentException.class, () -> new BandLimits(50, 25, "24-hour mean"));
        assertThrows(IllegalArgumentException.class, () -> new BandLimits(Double.NaN, 25, "24-hour mean"));
        assertThrows(IllegalArgumentException.class, () -> new BandLimits(10, 20, " "));
        var limits = new BandLimits(10, 20, "1-hour mean");
        assertThrows(IllegalArgumentException.class, () -> limits.classify(Double.POSITIVE_INFINITY));
    }

    @Test
    void cutsEachBandAtTheSameLimitsAsClassify() {
        var limits = new BandLimits(25, 50, "24-hour mean");

        assertEquals(new ValueRange(Double.NEGATIVE_INFINITY, 25), limits.rangeOf(HealthBand.SAFE));
        assertEquals(new ValueRange(25, 50), limits.rangeOf(HealthBand.WARNING));
        assertEquals(new ValueRange(50, Double.POSITIVE_INFINITY), limits.rangeOf(HealthBand.HIGH));
        for (var value : new double[] {0, 24.9, 25, 25.1, 50, 50.3, 400}) {
            var band = limits.classify(value);
            assertTrue(limits.rangeOf(band).contains(value), () -> value + " should be inside its own band");
        }
        assertFalse(limits.rangeOf(HealthBand.WARNING).hasUpperBound() && limits.rangeOf(HealthBand.HIGH).hasUpperBound());
        assertThrows(IllegalArgumentException.class, () -> new ValueRange(50, 25));
    }
}
