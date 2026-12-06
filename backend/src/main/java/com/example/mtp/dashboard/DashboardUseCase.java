package com.example.mtp.dashboard;

import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;

import java.util.List;

/** Read-only views of the stored readings for the dashboard. */
public interface DashboardUseCase {

    List<SensorSummary> sensors();

    /** Headline figures; samples are counted per health band when {@code guide} grades the metric. */
    Overview overview(ReadingFilter filter, Metric metric, HealthGuide guide);

    List<SensorSeries> timeSeries(ReadingFilter filter, Metric metric, TimeBucket bucket);

    List<LocationStatistics> locations(ReadingFilter filter, Metric metric);

    List<HourlyProfilePoint> hourlyProfile(ReadingFilter filter, Metric metric);

    Correlation correlation(ReadingFilter filter, Metric x, Metric y);

    /**
     * One page of readings, newest first, optionally only those at one health level of one variable.
     *
     * @throws com.example.mtp.dashboard.InvalidQueryException when the guide does not grade the variable
     */
    PageResult<ReadingRow> readings(ReadingFilter filter, LevelChoice level, PageRequest page);
}
