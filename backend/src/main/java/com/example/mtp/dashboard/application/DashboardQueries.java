package com.example.mtp.dashboard.application;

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

import java.util.List;

/** Aggregations computed by the database. */
public interface DashboardQueries {

    List<SensorSummary> sensors();

    /** Statistics without band counts; {@link #bandCounts} adds those for a guide. */
    Overview overview(ReadingFilter filter, Metric metric);

    /** Samples of {@code metric} per health band, labelled with the guide the limits came from. */
    Overview.BandSummary bandCounts(ReadingFilter filter, Metric metric, HealthGuide guide, BandLimits limits);

    /** Points ordered by sensor, then time. */
    List<SeriesPoint> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket);

    /** Ordered by average, highest first. */
    List<LocationStatistics> locations(ReadingFilter filter, Metric metric);

    /** Ordered by site type, then hour. */
    List<HourlyProfilePoint> hourlyProfile(ReadingFilter filter, Metric metric);

    /** An even sample of at most {@code limit} matching readings, spread over the period, in time order. */
    List<Correlation.Point> correlationPoints(ReadingFilter filter, Metric x, Metric y, int limit);

    Correlation.Summary correlationSummary(ReadingFilter filter, Metric x, Metric y);

    long countReadings(ReadingFilter filter, ValueFilter value);

    /** Newest first. */
    List<ReadingRow> readings(ReadingFilter filter, ValueFilter value, long offset, int limit);
}
