package com.example.mtp.dashboard.infrastructure;

import com.example.mtp.airquality.BandLimits;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.Correlation;
import com.example.mtp.dashboard.HourlyProfilePoint;
import com.example.mtp.dashboard.LocationStatistics;
import com.example.mtp.dashboard.Overview;
import com.example.mtp.dashboard.ReadingFilter;
import com.example.mtp.dashboard.ReadingRow;
import com.example.mtp.dashboard.SensorSummary;
import com.example.mtp.dashboard.SeriesPoint;
import com.example.mtp.dashboard.TimeBucket;
import com.example.mtp.dashboard.ValueFilter;
import com.example.mtp.dashboard.application.DashboardQueries;
import com.example.mtp.shared.jdbc.SqlValues;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.example.mtp.dashboard.infrastructure.DashboardSql.BAND_COUNTS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.CORRELATION_POINTS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.CORRELATION_SUMMARY;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.COUNT_READINGS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.HOURLY_PROFILE;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.LOCATIONS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.OVERVIEW_METRIC;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.OVERVIEW_READINGS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.PEAK;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.READINGS_PAGE;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.SENSORS;
import static com.example.mtp.dashboard.infrastructure.DashboardSql.TIME_SERIES;

/** The dashboard's read side: runs {@link DashboardSql} and maps rows to the application's read models. */
@Repository
@RequiredArgsConstructor
public class JdbcDashboardQueries implements DashboardQueries {

    private final JdbcClient jdbcClient;
    private final ReportingProperties reporting;

    @Override
    public List<SensorSummary> sensors() {
        return jdbcClient.sql(SENSORS)
                .query((rs, _) -> new SensorSummary(
                        rs.getString("sensor_id"),
                        rs.getString("location_name"),
                        rs.getString("site_type"),
                        rs.getBigDecimal("latitude"),
                        rs.getBigDecimal("longitude"),
                        rs.getLong("reading_count"),
                        SqlValues.instant(rs, "first_reading"),
                        SqlValues.instant(rs, "last_reading")))
                .list();
    }

    @Override
    public Overview overview(ReadingFilter filter, Metric metric) {
        var readings = FilterSql.of(filter);
        var withMetric = readings.withMetric("v", metric);
        var join = FilterSql.metricJoin("v", filter);

        var peak = jdbcClient.sql(PEAK.formatted(join, withMetric.where()))
                .params(withMetric.params())
                .query((rs, _) -> new Overview.Peak(
                        rs.getString("sensor_id"),
                        rs.getString("location_name"),
                        SqlValues.instant(rs, "time_stamp"),
                        rs.getBigDecimal("value")))
                .optional()
                .orElse(null);

        var statistics = jdbcClient.sql(OVERVIEW_METRIC.formatted(join, withMetric.where()))
                .params(withMetric.params())
                .query((rs, _) -> new Overview.MetricStatistics(
                        metric,
                        rs.getBigDecimal("average"),
                        rs.getBigDecimal("minimum"),
                        rs.getBigDecimal("maximum"),
                        rs.getLong("samples"),
                        rs.getLong("zero_filled"),
                        peak,
                        null))
                .single();

        return jdbcClient.sql(OVERVIEW_READINGS.formatted(readings.where()))
                .params(readings.params())
                .query((rs, _) -> new Overview(
                        rs.getLong("reading_count"),
                        rs.getInt("sensor_count"),
                        SqlValues.instant(rs, "first_reading"),
                        SqlValues.instant(rs, "last_reading"),
                        rs.getLong("flagged_readings"),
                        statistics))
                .single();
    }

    @Override
    public Overview.BandSummary bandCounts(ReadingFilter filter, Metric metric, HealthGuide guide, BandLimits limits) {
        var sql = FilterSql.of(filter)
                .withMetric("v", metric)
                .with("safeUpTo", BigDecimal.valueOf(limits.safeUpTo()))
                .with("warningUpTo", BigDecimal.valueOf(limits.warningUpTo()));
        return jdbcClient.sql(BAND_COUNTS.formatted(FilterSql.metricJoin("v", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new Overview.BandSummary(
                        guide, limits, rs.getLong("safe"), rs.getLong("warning"), rs.getLong("high")))
                .single();
    }

    @Override
    public List<SeriesPoint> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket) {
        var sql = FilterSql.of(filter).withMetric("v", metric).with("zone", reporting.zone());
        return jdbcClient.sql(TIME_SERIES.formatted(bucketStart(bucket), FilterSql.metricJoin("v", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new SeriesPoint(
                        rs.getString("sensor_id"),
                        rs.getString("location_name"),
                        SqlValues.instant(rs, "bucket_start"),
                        rs.getBigDecimal("average"),
                        rs.getBigDecimal("minimum"),
                        rs.getBigDecimal("maximum"),
                        rs.getLong("samples")))
                .list();
    }

    @Override
    public List<LocationStatistics> locations(ReadingFilter filter, Metric metric) {
        var sql = FilterSql.of(filter).withMetric("v", metric);
        return jdbcClient.sql(LOCATIONS.formatted(FilterSql.metricJoin("v", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new LocationStatistics(
                        rs.getString("sensor_id"),
                        rs.getString("location_name"),
                        rs.getString("site_type"),
                        rs.getBigDecimal("latitude"),
                        rs.getBigDecimal("longitude"),
                        rs.getBigDecimal("average"),
                        rs.getBigDecimal("minimum"),
                        rs.getBigDecimal("maximum"),
                        rs.getLong("samples"),
                        rs.getBigDecimal("latest_value"),
                        SqlValues.instant(rs, "latest_at")))
                .list();
    }

    @Override
    public List<HourlyProfilePoint> hourlyProfile(ReadingFilter filter, Metric metric) {
        var sql = FilterSql.of(filter).withMetric("v", metric).with("zone", reporting.zone());
        return jdbcClient.sql(HOURLY_PROFILE.formatted(FilterSql.metricJoin("v", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new HourlyProfilePoint(
                        rs.getString("site_type"),
                        rs.getInt("hour_of_day"),
                        rs.getBigDecimal("average"),
                        rs.getLong("samples")))
                .list();
    }

    @Override
    public List<Correlation.Point> correlationPoints(ReadingFilter filter, Metric x, Metric y, int limit) {
        var sql = FilterSql.of(filter).withMetric("vx", x).withMetric("vy", y).with("limit", limit);
        return jdbcClient.sql(CORRELATION_POINTS.formatted(
                        FilterSql.metricJoin("vx", filter), FilterSql.metricJoin("vy", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new Correlation.Point(
                        rs.getString("sensor_id"),
                        rs.getString("location_name"),
                        rs.getString("site_type"),
                        SqlValues.instant(rs, "time_stamp"),
                        rs.getBigDecimal("x_value"),
                        rs.getBigDecimal("y_value")))
                .list();
    }

    @Override
    public Correlation.Summary correlationSummary(ReadingFilter filter, Metric x, Metric y) {
        var sql = FilterSql.of(filter).withMetric("vx", x).withMetric("vy", y);
        return jdbcClient.sql(CORRELATION_SUMMARY.formatted(
                        FilterSql.metricJoin("vx", filter), FilterSql.metricJoin("vy", filter), sql.where()))
                .params(sql.params())
                .query((rs, _) -> new Correlation.Summary(rs.getBigDecimal("coefficient"), rs.getLong("samples")))
                .single();
    }

    @Override
    public long countReadings(ReadingFilter filter, ValueFilter value) {
        var sql = FilterSql.of(filter).and(value, filter);
        return jdbcClient.sql(COUNT_READINGS.formatted(sql.where()))
                .params(sql.params())
                .query(Long.class)
                .single();
    }

    @Override
    public List<ReadingRow> readings(ReadingFilter filter, ValueFilter value, long offset, int limit) {
        var sql = FilterSql.of(filter).and(value, filter).with("limit", limit).with("offset", offset);
        return jdbcClient.sql(READINGS_PAGE.formatted(sql.where()))
                .params(sql.params())
                .query(ReadingCell::from)
                .list()
                .stream()
                .collect(Collectors.groupingBy(ReadingCell::readingId, LinkedHashMap::new, Collectors.toList()))
                .values().stream()
                .map(ReadingCell::toRow)
                .toList();
    }

    /** SQL for the start of a time bucket; the unit comes from the enum, never from user input. */
    private static String bucketStart(TimeBucket bucket) {
        return switch (bucket) {
            case RAW -> "r.time_stamp";
            case HOUR -> "date_trunc('hour', r.time_stamp, :zone)";
            case DAY -> "date_trunc('day', r.time_stamp, :zone)";
            case WEEK -> "date_trunc('week', r.time_stamp, :zone)";
            case MONTH -> "date_trunc('month', r.time_stamp, :zone)";
        };
    }

    /** One variable of one reading, as the page query returns them: a reading arrives as several cells. */
    private record ReadingCell(
            UUID readingId,
            String sensorId,
            String locationName,
            String siteType,
            Instant timestamp,
            String status,
            String metricCode,
            BigDecimal value,
            boolean zeroFilled) {

        static ReadingCell from(ResultSet rs, int rowNumber) throws SQLException {
            var storageCode = rs.getString("metric_code");
            return new ReadingCell(
                    SqlValues.uuid(rs, "reading_id"),
                    rs.getString("sensor_id"),
                    rs.getString("location_name"),
                    rs.getString("site_type"),
                    SqlValues.instant(rs, "time_stamp"),
                    rs.getString("status"),
                    Metric.fromCode(storageCode).map(Metric::name).orElse(storageCode),
                    rs.getBigDecimal("value"),
                    "ZERO_FILLED".equals(rs.getString("data_quality")));
        }

        /** The cells of one reading as one table row; missing values are left out. */
        static ReadingRow toRow(List<ReadingCell> cells) {
            var first = cells.getFirst();
            var values = new LinkedHashMap<String, BigDecimal>();
            cells.stream().filter(cell -> cell.value() != null).forEach(cell -> values.put(cell.metricCode(), cell.value()));
            var zeroFilled = cells.stream().filter(ReadingCell::zeroFilled).map(ReadingCell::metricCode).toList();
            return new ReadingRow(first.readingId(), first.sensorId(), first.locationName(), first.siteType(),
                    first.timestamp(), first.status(), values, zeroFilled);
        }
    }
}
