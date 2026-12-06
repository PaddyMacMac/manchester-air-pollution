package com.example.mtp.importing.domain;

import com.example.mtp.airquality.DataQuality;
import com.example.mtp.airquality.Pollutant;
import com.example.mtp.airquality.SensorStatus;
import com.example.mtp.airquality.SiteType;
import com.example.mtp.airquality.WindDirection;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ReadingRowMapperTest {

    private final ReadingRowMapper mapper = new ReadingRowMapper();

    @Test
    void mapsAValidLine() {
        var accepted = assertInstanceOf(RowResult.Accepted.class, mapper.map(RowFixture.line2().toRow()));
        var reading = accepted.reading();

        assertEquals(2, accepted.lineNumber());
        assertEquals(UUID.fromString("200b2903-4642-4c45-8d03-f17af4d375c1"), reading.readingId());
        assertEquals("MCR-008", reading.sensor().sensorId());
        assertEquals("A6 Stockport Road, Levenshulme", reading.sensor().locationName());
        assertEquals(SiteType.SUBURBAN_ROADSIDE, reading.sensor().siteType());
        assertEquals(Instant.parse("2026-12-02T06:06:05Z"), reading.timestamp());
        assertEquals(SensorStatus.OK, reading.status());
        assertEquals(8, reading.measurements().size());
        assertEquals(new BigDecimal("23.7"), reading.measurement(Pollutant.NO2).orElseThrow().value());
        assertEquals(WindDirection.SW, reading.weather().windDirection());
        assertEquals(148, reading.traffic().vehicleCount15Min());
        assertEquals(-64, reading.device().signalDbm());
        assertEquals(0, reading.zeroFilledCount());
    }

    @Test
    void storesTheOzonePlaceholderAsZeroFilled() {
        var row = RowFixture.line2().with("O3_ugm3", "2").toRow();

        var reading = assertInstanceOf(RowResult.Accepted.class, mapper.map(row)).reading();
        var ozone = reading.measurement(Pollutant.O3).orElseThrow();

        assertEquals(new BigDecimal("0.0"), ozone.value());
        assertEquals(DataQuality.ZERO_FILLED, ozone.quality());
    }

    @Test
    void keepsAGenuineReadingOfTwoPointZero() {
        var row = RowFixture.line2().with("O3_ugm3", "2.0").toRow();

        var ozone = assertInstanceOf(RowResult.Accepted.class, mapper.map(row)).reading()
                .measurement(Pollutant.O3).orElseThrow();

        assertEquals(new BigDecimal("2.0"), ozone.value());
        assertEquals(DataQuality.MEASURED, ozone.quality());
    }

    @Test
    void honoursZeroFilledFlagsWrittenByTheCleaningStep() {
        var row = RowFixture.line2()
                .with("O3_ugm3", "0.0")
                .with("status", "CHECK_CAL")
                .with("qc_flag", "O3_ZERO_FILLED;SENSOR_CHECK_CAL")
                .toRow();

        var reading = assertInstanceOf(RowResult.Accepted.class, mapper.map(row)).reading();

        assertEquals(DataQuality.ZERO_FILLED, reading.measurement(Pollutant.O3).orElseThrow().quality());
        assertEquals(SensorStatus.CHECK_CAL, reading.status());
        assertEquals(1, reading.zeroFilledCount());
    }

    @Test
    void reportsEveryProblemOnTheLine() {
        var row = RowFixture.line2()
                .with("guid", "not-a-uuid")
                .with("NO2_ugm3", " ")
                .with("humidity_pct", "120")
                .with("wind_dir", "UP")
                .toRow();

        var rejected = assertInstanceOf(RowResult.Rejected.class, mapper.map(row));

        assertEquals(List.of(
                "guid: 'not-a-uuid' is not a valid UUID",
                "NO2_ugm3: value is missing",
                "humidity_pct: 120 is outside the allowed range 0 to 100",
                "wind_dir: 'UP' is not recognised; expected a compass point such as SW"), rejected.errors());
    }

    @Test
    void rejectsAFractionalVehicleCount() {
        var rejected = assertInstanceOf(RowResult.Rejected.class,
                mapper.map(RowFixture.line2().with("vehicle_count_15min", "148.5").toRow()));

        assertEquals(List.of("vehicle_count_15min: 148.5 is not a whole number"), rejected.errors());
    }

    @Test
    void acceptsTimestampsWithAnOffset() {
        var row = RowFixture.line2().with("time_stamp", "2026-12-02T07:06:05+01:00").toRow();

        var reading = assertInstanceOf(RowResult.Accepted.class, mapper.map(row)).reading();

        assertEquals(Instant.parse("2026-12-02T06:06:05Z"), reading.timestamp());
    }

    @Test
    void startsWithTheProblemsFoundWhileReadingTheLine() {
        var raw = RowFixture.line2().toRow();
        var row = new RawCsvRow(raw.lineNumber(), Map.copyOf(raw.values()), List.of("expected 25 values but found 26"));

        var rejected = assertInstanceOf(RowResult.Rejected.class, mapper.map(row));

        assertEquals(List.of("expected 25 values but found 26"), rejected.errors());
    }

    @Test
    void matchesHeadersCaseInsensitively() {
        var row = RowFixture.line2().without("CO2_ppm").with("co2_PPM", "500.5").toRow();

        var reading = assertInstanceOf(RowResult.Accepted.class, mapper.map(row)).reading();

        assertTrue(reading.measurement(Pollutant.CO2).isPresent());
        assertEquals(new BigDecimal("500.5"), reading.measurement(Pollutant.CO2).orElseThrow().value());
    }
}
