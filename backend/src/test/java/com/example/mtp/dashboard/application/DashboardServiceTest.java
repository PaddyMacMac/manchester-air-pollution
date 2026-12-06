package com.example.mtp.dashboard.application;

import com.example.mtp.airquality.BandLimits;
import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.airquality.ValueRange;
import com.example.mtp.dashboard.Correlation;
import com.example.mtp.dashboard.HourlyProfilePoint;
import com.example.mtp.dashboard.InvalidQueryException;
import com.example.mtp.dashboard.LevelChoice;
import com.example.mtp.dashboard.LocationStatistics;
import com.example.mtp.dashboard.Overview;
import com.example.mtp.dashboard.PageRequest;
import com.example.mtp.dashboard.ReadingFilter;
import com.example.mtp.dashboard.ReadingRow;
import com.example.mtp.dashboard.SensorSummary;
import com.example.mtp.dashboard.SeriesPoint;
import com.example.mtp.dashboard.TimeBucket;
import com.example.mtp.dashboard.ValueFilter;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DashboardServiceTest {

    private final CannedQueries queries = new CannedQueries();
    private final DashboardService service = new DashboardService(queries);

    @Test
    void groupsTimeSeriesPointsIntoOneSeriesPerSensor() {
        queries.series = List.of(
                point("MCR-001", "Oxford Road / Whitworth Park", "2026-12-02T06:18:20Z", "42.3"),
                point("MCR-001", "Oxford Road / Whitworth Park", "2026-12-02T07:23:10Z", "54.9"),
                point("MCR-002", "Piccadilly Gardens", "2026-12-02T06:17:01Z", "28.3"));

        var series = service.timeSeries(ReadingFilter.everything(), Metric.NO2, TimeBucket.RAW);

        assertEquals(2, series.size());
        assertEquals("MCR-001", series.get(0).sensorId());
        assertEquals(2, series.get(0).points().size());
        assertEquals(new BigDecimal("54.9"), series.get(0).points().get(1).average());
        assertEquals("Piccadilly Gardens", series.get(1).locationName());
    }

    @Test
    void countsSamplesPerBandWhenTheGuideGradesTheMetric() {
        var overview = service.overview(ReadingFilter.everything(), Metric.NO2, HealthGuide.WHO_2021);

        var bands = overview.statistics().bands();
        assertEquals(HealthGuide.WHO_2021, bands.guide());
        assertEquals(new BandLimits(25, 50, "24-hour mean"), bands.limits());
        assertEquals(List.of(HealthGuide.WHO_2021), queries.bandGuides);
        assertEquals(100, bands.total());
    }

    @Test
    void leavesBandsOutWhenTheGuideDoesNotGradeTheMetric() {
        var temperature = service.overview(ReadingFilter.everything(), Metric.TEMPERATURE, HealthGuide.WHO_2021);
        var carbonMonoxide = service.overview(ReadingFilter.everything(), Metric.CO, HealthGuide.UK_DAQI);

        assertNull(temperature.statistics().bands());
        assertNull(carbonMonoxide.statistics().bands());
        assertTrue(queries.bandGuides.isEmpty());
    }

    @Test
    void refusesToCorrelateAVariableWithItself() {
        var filter = ReadingFilter.everything();

        assertThrows(InvalidQueryException.class, () -> service.correlation(filter, Metric.NO2, Metric.NO2));
    }

    @Test
    void plotsASampleOfThePointsButKeepsTheFullSampleCount() {
        var limit = DashboardService.CORRELATION_POINT_LIMIT;
        queries.correlationPoints = IntStream.range(0, limit)
                .mapToObj(index -> new Correlation.Point("MCR-003", "Mancunian Way / Chester Road", "urban_roadside",
                        Instant.EPOCH.plusSeconds(index), BigDecimal.valueOf(index), BigDecimal.ONE))
                .toList();
        queries.correlationSummary = new Correlation.Summary(new BigDecimal("0.9312"), 7_500);

        var correlation = service.correlation(ReadingFilter.everything(), Metric.VEHICLE_COUNT, Metric.NO2);

        assertEquals(limit, correlation.points().size());
        assertTrue(correlation.truncated());
        assertEquals(7_500, correlation.samples());
        assertEquals(new BigDecimal("0.9312"), correlation.coefficient());
    }

    @Test
    void skipsThePageQueryWhenNothingMatches() {
        queries.readingCount = 0;

        var page = service.readings(ReadingFilter.everything(), LevelChoice.ANY, new PageRequest(0, 25));

        assertEquals(0, page.totalItems());
        assertEquals(0, page.totalPages());
        assertTrue(page.items().isEmpty());
        assertFalse(queries.pageQueried);
        assertEquals(ValueFilter.NONE, queries.valueFilter);
    }

    @Test
    void turnsAHealthLevelIntoTheValueRangeItCovers() {
        queries.readingCount = 30;

        service.readings(ReadingFilter.everything(),
                new LevelChoice.AtLevel(Metric.NO2, HealthGuide.WHO_2021, HealthBand.HIGH), new PageRequest(0, 25));

        assertEquals(new ValueFilter.Within(Metric.NO2, new ValueRange(50, Double.POSITIVE_INFINITY)), queries.valueFilter);
        assertTrue(queries.pageQueried);
    }

    @Test
    void refusesALevelTheGuideDoesNotGrade() {
        var temperature = new LevelChoice.AtLevel(Metric.TEMPERATURE, HealthGuide.WHO_2021, HealthBand.HIGH);
        var carbonMonoxide = new LevelChoice.AtLevel(Metric.CO, HealthGuide.UK_DAQI, HealthBand.SAFE);

        assertThrows(InvalidQueryException.class,
                () -> service.readings(ReadingFilter.everything(), temperature, new PageRequest(0, 25)));
        assertThrows(InvalidQueryException.class,
                () -> service.readings(ReadingFilter.everything(), carbonMonoxide, new PageRequest(0, 25)));
    }

    private static SeriesPoint point(String sensorId, String location, String timestamp, String value) {
        var number = new BigDecimal(value);
        return new SeriesPoint(sensorId, location, Instant.parse(timestamp), number, number, number, 1);
    }

    /** Returns whatever the test put in its fields. */
    private static final class CannedQueries implements DashboardQueries {

        List<SeriesPoint> series = List.of();
        List<Correlation.Point> correlationPoints = List.of();
        Correlation.Summary correlationSummary = new Correlation.Summary(null, 0);
        long readingCount;
        boolean pageQueried;
        ValueFilter valueFilter;
        final List<HealthGuide> bandGuides = new ArrayList<>();

        @Override
        public List<SensorSummary> sensors() {
            return List.of();
        }

        @Override
        public Overview overview(ReadingFilter filter, Metric metric) {
            return new Overview(0, 0, null, null, 0,
                    new Overview.MetricStatistics(metric, null, null, null, 0, 0, null, null));
        }

        @Override
        public Overview.BandSummary bandCounts(ReadingFilter filter, Metric metric, HealthGuide guide, BandLimits limits) {
            bandGuides.add(guide);
            return new Overview.BandSummary(guide, limits, 12, 58, 30);
        }

        @Override
        public List<SeriesPoint> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket) {
            return series;
        }

        @Override
        public List<LocationStatistics> locations(ReadingFilter filter, Metric metric) {
            return List.of();
        }

        @Override
        public List<HourlyProfilePoint> hourlyProfile(ReadingFilter filter, Metric metric) {
            return List.of();
        }

        @Override
        public List<Correlation.Point> correlationPoints(ReadingFilter filter, Metric x, Metric y, int limit) {
            return new ArrayList<>(correlationPoints.subList(0, Math.min(limit, correlationPoints.size())));
        }

        @Override
        public Correlation.Summary correlationSummary(ReadingFilter filter, Metric x, Metric y) {
            return correlationSummary;
        }

        @Override
        public long countReadings(ReadingFilter filter, ValueFilter value) {
            valueFilter = value;
            return readingCount;
        }

        @Override
        public List<ReadingRow> readings(ReadingFilter filter, ValueFilter value, long offset, int limit) {
            pageQueried = true;
            return List.of();
        }
    }
}
