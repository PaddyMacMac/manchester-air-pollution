package com.example.mtp.dashboard.web;

import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.Correlation;
import com.example.mtp.dashboard.DashboardUseCase;
import com.example.mtp.dashboard.HourlyProfilePoint;
import com.example.mtp.dashboard.InvalidQueryException;
import com.example.mtp.dashboard.LevelChoice;
import com.example.mtp.dashboard.LocationStatistics;
import com.example.mtp.dashboard.Overview;
import com.example.mtp.dashboard.PageRequest;
import com.example.mtp.dashboard.PageResult;
import com.example.mtp.dashboard.ReadingFilter;
import com.example.mtp.dashboard.ReadingRow;
import com.example.mtp.dashboard.SensorSeries;
import com.example.mtp.dashboard.SensorSummary;
import com.example.mtp.dashboard.TimeBucket;
import com.example.mtp.shared.web.ApiExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.format.support.DefaultFormattingConversionService;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The web layer on its own: request parameters bind to filters and codes, use-case results come back
 * as JSON, and bad input becomes a 400. No Spring Boot context, security or database; the use case is
 * a hand-written fake that records what it was asked.
 */
class DashboardWebLayerTest {

    private final RecordingDashboard dashboard = new RecordingDashboard();
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        var conversions = new DefaultFormattingConversionService();
        conversions.addConverter(new CodeConverters.MetricConverter());
        conversions.addConverter(new CodeConverters.TimeBucketConverter());
        conversions.addConverter(new CodeConverters.HealthGuideConverter());
        conversions.addConverter(new CodeConverters.HealthBandConverter());
        mockMvc = MockMvcBuilders.standaloneSetup(new DashboardController(dashboard), new CatalogController(dashboard))
                .setControllerAdvice(new ApiExceptionHandler())
                .setConversionService(conversions)
                .build();
    }

    @Test
    void overviewDefaultsToNitrogenDioxideUnderTheWhoGuide() throws Exception {
        mockMvc.perform(get("/api/dashboard/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readingCount").value(100))
                .andExpect(jsonPath("$.statistics.metric").value("NO2"));

        assertEquals(Metric.NO2, dashboard.metric);
        assertEquals(HealthGuide.WHO_2021, dashboard.guide);
        assertEquals(ReadingFilter.everything(), dashboard.filter);
    }

    @Test
    void readsCodesInAnyCaseAndBindsTheFilter() throws Exception {
        mockMvc.perform(get("/api/dashboard/time-series")
                        .param("metric", "pm2.5")
                        .param("bucket", "day")
                        .param("sensorIds", "MCR-001", "MCR-002")
                        .param("from", "2026-12-02T07:00:00Z")
                        .param("includeFlagged", "false"))
                .andExpect(status().isOk());

        assertEquals(Metric.PM2_5, dashboard.metric);
        assertEquals(TimeBucket.DAY, dashboard.bucket);
        assertEquals(Set.of("MCR-001", "MCR-002"), dashboard.filter.sensorIds());
        assertEquals(Instant.parse("2026-12-02T07:00:00Z"), dashboard.filter.from());
        assertFalse(dashboard.filter.includeFlagged());

        mockMvc.perform(get("/api/dashboard/overview").param("metric", "NOx").param("guide", "uk-daqi"))
                .andExpect(status().isOk());
        assertEquals(Metric.NOX, dashboard.metric);
        assertEquals(HealthGuide.UK_DAQI, dashboard.guide);
    }

    @Test
    void answers400ForUnknownCodesAndInvalidQueries() throws Exception {
        mockMvc.perform(get("/api/dashboard/overview").param("metric", "SMOG")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/dashboard/overview").param("guide", "EPA_AQI")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/dashboard/correlation").param("x", "NO2").param("y", "NO2"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid request"));
    }

    @Test
    void filtersReadingsByTheLevelOfAVariable() throws Exception {
        mockMvc.perform(get("/api/readings").param("metric", "no2").param("level", "high").param("guide", "uk-daqi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(0));
        assertEquals(new LevelChoice.AtLevel(Metric.NO2, HealthGuide.UK_DAQI, HealthBand.HIGH), dashboard.level);

        mockMvc.perform(get("/api/readings")).andExpect(status().isOk());
        assertEquals(LevelChoice.ANY, dashboard.level);

        mockMvc.perform(get("/api/readings").param("level", "HIGH")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/readings").param("metric", "NO2").param("level", "SEVERE")).andExpect(status().isBadRequest());
    }

    @Test
    void listsTheVariablesAndHealthGuides() throws Exception {
        mockMvc.perform(get("/api/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(16))
                .andExpect(jsonPath("$[3].code").value("NO2"));

        mockMvc.perform(get("/api/health-guides"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("WHO_2021"))
                .andExpect(jsonPath("$[0].bands.length()").value(5))
                .andExpect(jsonPath("$[1].code").value("UK_DAQI"))
                .andExpect(jsonPath("$[1].bands[1].safeUpTo").value(200.0));
    }

    /** Returns fixed answers and remembers the last request. */
    private static final class RecordingDashboard implements DashboardUseCase {

        ReadingFilter filter;
        Metric metric;
        HealthGuide guide;
        TimeBucket bucket;
        LevelChoice level;

        @Override
        public List<SensorSummary> sensors() {
            return List.of();
        }

        @Override
        public Overview overview(ReadingFilter filter, Metric metric, HealthGuide guide) {
            this.filter = filter;
            this.metric = metric;
            this.guide = guide;
            var statistics = new Overview.MetricStatistics(metric, new BigDecimal("42.049"), new BigDecimal("21.7"),
                    new BigDecimal("79.8"), 100, 0, null, null);
            return new Overview(100, 10, Instant.parse("2026-12-02T06:06:05Z"), Instant.parse("2026-12-02T21:10:59Z"),
                    7, statistics);
        }

        @Override
        public List<SensorSeries> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket) {
            this.filter = filter;
            this.metric = metric;
            this.bucket = bucket;
            return List.of();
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
        public Correlation correlation(ReadingFilter filter, Metric x, Metric y) {
            if (x == y) {
                throw new InvalidQueryException("Choose two different variables to correlate.");
            }
            return new Correlation(x, y, null, 0, List.of(), false);
        }

        @Override
        public PageResult<ReadingRow> readings(ReadingFilter filter, LevelChoice level, PageRequest page) {
            this.filter = filter;
            this.level = level;
            return PageResult.of(List.of(), page, 0);
        }
    }
}
