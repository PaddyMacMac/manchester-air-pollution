package com.example.mtp.airquality;

import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CodesTest {

    @Test
    void readsCodesAsWrittenInTheExport() {
        assertEquals(Optional.of(SiteType.URBAN_ROADSIDE), SiteType.fromCode("urban_roadside"));
        assertEquals(Optional.of(SensorStatus.CHECK_CAL), SensorStatus.fromCode("CHECK_CAL"));
        assertEquals(Optional.of(WindDirection.SW), WindDirection.fromCode("SW"));
    }

    @Test
    void toleratesCaseSpacesHyphensAndDots() {
        assertEquals(Optional.of(SensorStatus.CHECK_CAL), SensorStatus.fromCode(" check-cal "));
        assertEquals(Optional.of(Pollutant.PM2_5), Pollutant.fromCode("PM2.5"));
        assertEquals(Optional.of(Metric.NOX), Metric.fromCode("NOx"));
        assertEquals(Optional.of(Metric.VEHICLE_COUNT), Metric.fromCode("vehicle count"));
    }

    @Test
    void returnsEmptyForUnknownOrBlankCodes() {
        assertEquals(Optional.empty(), SiteType.fromCode("moon_base"));
        assertEquals(Optional.empty(), WindDirection.fromCode(""));
        assertEquals(Optional.empty(), Metric.fromCode(null));
    }

    @Test
    void usesThePollutantTableCodeForStorage() {
        assertEquals("NOx", Metric.NOX.storageCode());
        assertEquals("PM2_5", Metric.PM2_5.storageCode());
        assertEquals("VEHICLE_COUNT", Metric.VEHICLE_COUNT.storageCode());
        assertEquals(MetricCategory.TRAFFIC, Metric.VEHICLE_COUNT.category());
    }
}
