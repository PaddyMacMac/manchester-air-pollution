package com.example.mtp.airquality;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The records refuse values that cannot be true, so invalid readings never reach the database. */
class ModelInvariantsTest {

    @Test
    void geoPointsStayOnTheGlobe() {
        var piccadilly = new GeoPoint(new BigDecimal("53.480631"), new BigDecimal("-2.237163"));

        assertEquals(new BigDecimal("53.480631"), piccadilly.latitude());
        assertThrows(IllegalArgumentException.class, () -> new GeoPoint(new BigDecimal("90.1"), BigDecimal.ZERO));
        assertThrows(IllegalArgumentException.class, () -> new GeoPoint(BigDecimal.ZERO, new BigDecimal("-180.5")));
        assertThrows(NullPointerException.class, () -> new GeoPoint(null, BigDecimal.ZERO));
    }

    @Test
    void sensorsTrimTheirTextAndRejectBlanks() {
        var sensor = new Sensor("  MCR-002 ", " Piccadilly Gardens ", SiteType.URBAN_CENTRE);

        assertEquals("MCR-002", sensor.sensorId());
        assertEquals("Piccadilly Gardens", sensor.locationName());
        assertThrows(IllegalArgumentException.class, () -> new Sensor(" ", "Piccadilly Gardens", SiteType.URBAN_CENTRE));
        assertThrows(IllegalArgumentException.class,
                () -> new Sensor("MCR-002", "x".repeat(Sensor.MAX_LOCATION_LENGTH + 1), SiteType.URBAN_CENTRE));
    }

    @Test
    void sensorsDescribeTheSameSiteWhenLocationAndTypeMatch() {
        var first = new Sensor("MCR-007", "Princess Road / Moss Side", SiteType.URBAN_ROADSIDE);
        var renamed = new Sensor("MCR-007", "Princess Road", SiteType.URBAN_ROADSIDE);

        assertTrue(first.describesSameSiteAs(new Sensor("MCR-007", "Princess Road / Moss Side", SiteType.URBAN_ROADSIDE)));
        assertFalse(first.describesSameSiteAs(renamed));
    }

    @Test
    void pollutantValuesAreNeverNegativeAndPlaceholdersAreMarked() {
        var zeroFilled = PollutantMeasurement.zeroFilled(Pollutant.O3);

        assertTrue(zeroFilled.isZeroFilled());
        assertEquals(0, BigDecimal.ZERO.compareTo(zeroFilled.value()));
        assertFalse(PollutantMeasurement.measured(Pollutant.NO2, new BigDecimal("42.3")).isZeroFilled());
        assertThrows(IllegalArgumentException.class,
                () -> PollutantMeasurement.measured(Pollutant.NO2, new BigDecimal("-0.1")));
    }

    @Test
    void metricsKnowTheirStorageCodeUnitAndCategory() {
        assertEquals("NOx", Metric.NOX.storageCode());
        assertEquals("PM2_5", Metric.PM2_5.storageCode());
        assertEquals("VEHICLE_COUNT", Metric.VEHICLE_COUNT.storageCode());
        assertEquals("µg/m³", Metric.NO2.unit());
        assertEquals(MetricCategory.TRAFFIC, Metric.VEHICLE_SPEED.category());
        assertEquals(16, Metric.values().length);
    }
}
