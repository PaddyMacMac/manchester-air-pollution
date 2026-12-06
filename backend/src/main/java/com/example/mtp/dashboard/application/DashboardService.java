package com.example.mtp.dashboard.application;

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
import com.example.mtp.dashboard.SeriesPoint;
import com.example.mtp.dashboard.TimeBucket;
import com.example.mtp.dashboard.ValueFilter;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

/** Shapes database aggregates into what the dashboard charts and the readings table show. */
public final class DashboardService implements DashboardUseCase {

    /** Scatter plots stay readable and responsive up to about this many points. */
    public static final int CORRELATION_POINT_LIMIT = 1_000;

    private final DashboardQueries queries;
    private final SensorCatalogue catalogue;

    public DashboardService(DashboardQueries queries, SensorCatalogue catalogue) {
        this.queries = Objects.requireNonNull(queries, "queries");
        this.catalogue = Objects.requireNonNull(catalogue, "catalogue");
    }

    /** Without a shared catalogue: every call reads the sensors afresh. For tests and tools. */
    public DashboardService(DashboardQueries queries) {
        this(queries, new SensorCatalogue(queries::sensors));
    }

    @Override
    public List<SensorSummary> sensors() {
        return catalogue.sensors();
    }

    @Override
    public Overview overview(ReadingFilter filter, Metric metric, HealthGuide guide) {
        var overview = queries.overview(filter, metric);
        return guide.limitsFor(metric)
                .map(limits -> queries.bandCounts(filter, metric, guide, limits))
                .map(bands -> overview.withStatistics(overview.statistics().withBands(bands)))
                .orElse(overview);
    }

    @Override
    public List<SensorSeries> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket) {
        return queries.timeSeries(filter, metric, bucket).stream()
                .collect(Collectors.groupingBy(SeriesPoint::sensorId, LinkedHashMap::new, Collectors.toList()))
                .values().stream()
                .map(DashboardService::toSeries)
                .toList();
    }

    @Override
    public List<LocationStatistics> locations(ReadingFilter filter, Metric metric) {
        return queries.locations(filter, metric);
    }

    @Override
    public List<HourlyProfilePoint> hourlyProfile(ReadingFilter filter, Metric metric) {
        return queries.hourlyProfile(filter, metric);
    }

    @Override
    public Correlation correlation(ReadingFilter filter, Metric x, Metric y) {
        if (x == y) {
            throw new InvalidQueryException("Choose two different variables to correlate.");
        }
        var points = queries.correlationPoints(filter, x, y, CORRELATION_POINT_LIMIT);
        var summary = queries.correlationSummary(filter, x, y);
        return new Correlation(x, y, summary.coefficient(), summary.samples(), points, summary.samples() > points.size());
    }

    @Override
    public PageResult<ReadingRow> readings(ReadingFilter filter, LevelChoice level, PageRequest page) {
        var value = valueFilter(level);
        var total = queries.countReadings(filter, value);
        var items = total == 0 ? List.<ReadingRow>of() : queries.readings(filter, value, page.offset(), page.size());
        return PageResult.of(items, page, total);
    }

    /** The value range a level stands for, under its guide's limits for the variable. */
    static ValueFilter valueFilter(LevelChoice level) {
        return switch (level) {
            case LevelChoice.AnyLevel() -> ValueFilter.NONE;
            case LevelChoice.AtLevel(var metric, var guide, var band) -> guide.limitsFor(metric)
                    .<ValueFilter>map(limits -> new ValueFilter.Within(metric, limits.rangeOf(band)))
                    .orElseThrow(() -> new InvalidQueryException(
                            "No health levels for " + metric.label() + " in the " + guide.label() + "."));
        };
    }

    private static SensorSeries toSeries(List<SeriesPoint> points) {
        var first = points.getFirst();
        var values = points.stream()
                .map(point -> new SensorSeries.Value(
                        point.bucketStart(), point.average(), point.minimum(), point.maximum(), point.samples()))
                .toList();
        return new SensorSeries(first.sensorId(), first.locationName(), values);
    }
}
