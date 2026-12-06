package com.example.mtp.dashboard.infrastructure;

/**
 * The dashboard's SQL. Every variable is read through the {@code reading_metric_values} view, so one
 * parameterised query serves pollutants, weather, traffic and device metrics alike. The {@code %s}
 * slots take fixed fragments from {@link FilterSql} and {@link JdbcDashboardQueries}; values are
 * always bound parameters.
 */
final class DashboardSql {

    static final String SENSORS = """
            SELECT s.sensor_id, s.location_name, s.site_type,
                   ROUND(AVG(r.latitude), 6)  AS latitude,
                   ROUND(AVG(r.longitude), 6) AS longitude,
                   COUNT(r.reading_id)        AS reading_count,
                   MIN(r.time_stamp)          AS first_reading,
                   MAX(r.time_stamp)          AS last_reading
            FROM sensors s
            LEFT JOIN readings r ON r.sensor_id = s.sensor_id
            GROUP BY s.sensor_id, s.location_name, s.site_type
            ORDER BY s.sensor_id
            """;

    static final String OVERVIEW_READINGS = """
            SELECT COUNT(*)                                 AS reading_count,
                   COUNT(DISTINCT r.sensor_id)              AS sensor_count,
                   MIN(r.time_stamp)                        AS first_reading,
                   MAX(r.time_stamp)                        AS last_reading,
                   COUNT(*) FILTER (WHERE r.status <> 'OK') AS flagged_readings
            FROM readings r
            WHERE %s
            """;

    static final String OVERVIEW_METRIC = """
            SELECT ROUND(AVG(v.value), 3)                              AS average,
                   MIN(v.value)                                        AS minimum,
                   MAX(v.value)                                        AS maximum,
                   COUNT(*)                                            AS samples,
                   COUNT(*) FILTER (WHERE v.data_quality = 'ZERO_FILLED') AS zero_filled
            FROM readings r
            %s
            WHERE %s
            """;

    /** Same boundaries as {@code BandLimits.classify}: each limit belongs to the lower band. */
    static final String BAND_COUNTS = """
            SELECT COUNT(*) FILTER (WHERE v.value <= :safeUpTo)                            AS safe,
                   COUNT(*) FILTER (WHERE v.value > :safeUpTo AND v.value <= :warningUpTo) AS warning,
                   COUNT(*) FILTER (WHERE v.value > :warningUpTo)                          AS high
            FROM readings r
            %s
            WHERE %s
            """;

    static final String PEAK = """
            SELECT r.sensor_id, s.location_name, r.time_stamp, v.value
            FROM readings r
            JOIN sensors s ON s.sensor_id = r.sensor_id
            %s
            WHERE %s
            ORDER BY v.value DESC, r.time_stamp
            LIMIT 1
            """;

    static final String TIME_SERIES = """
            SELECT r.sensor_id, s.location_name, %s AS bucket_start,
                   ROUND(AVG(v.value), 3) AS average,
                   MIN(v.value)           AS minimum,
                   MAX(v.value)           AS maximum,
                   COUNT(*)               AS samples
            FROM readings r
            JOIN sensors s ON s.sensor_id = r.sensor_id
            %s
            WHERE %s
            GROUP BY 1, 2, 3
            ORDER BY 1, 3
            """;

    static final String LOCATIONS = """
            SELECT r.sensor_id, s.location_name, s.site_type,
                   ROUND(AVG(r.latitude), 6)  AS latitude,
                   ROUND(AVG(r.longitude), 6) AS longitude,
                   ROUND(AVG(v.value), 3)     AS average,
                   MIN(v.value)               AS minimum,
                   MAX(v.value)               AS maximum,
                   COUNT(*)                   AS samples,
                   (ARRAY_AGG(v.value ORDER BY r.time_stamp DESC))[1] AS latest_value,
                   MAX(r.time_stamp)          AS latest_at
            FROM readings r
            JOIN sensors s ON s.sensor_id = r.sensor_id
            %s
            WHERE %s
            GROUP BY r.sensor_id, s.location_name, s.site_type
            ORDER BY average DESC, r.sensor_id
            """;

    static final String HOURLY_PROFILE = """
            SELECT s.site_type,
                   EXTRACT(HOUR FROM r.time_stamp AT TIME ZONE :zone)::int AS hour_of_day,
                   ROUND(AVG(v.value), 3) AS average,
                   COUNT(*)               AS samples
            FROM readings r
            JOIN sensors s ON s.sensor_id = r.sensor_id
            %s
            WHERE %s
            GROUP BY 1, 2
            ORDER BY 1, 2
            """;

    /** An even spread over the period: every n-th matching reading, n chosen to stay within :limit. */
    static final String CORRELATION_POINTS = """
            SELECT sensor_id, location_name, site_type, time_stamp, x_value, y_value
            FROM (
                SELECT r.sensor_id, s.location_name, s.site_type, r.time_stamp,
                       vx.value AS x_value, vy.value AS y_value,
                       ROW_NUMBER() OVER (ORDER BY r.time_stamp, r.sensor_id) - 1 AS position,
                       COUNT(*) OVER () AS matching
                FROM readings r
                JOIN sensors s ON s.sensor_id = r.sensor_id
                %s
                %s
                WHERE %s
            ) paired
            WHERE position %% CEIL(matching::numeric / :limit)::bigint = 0
            ORDER BY time_stamp, sensor_id
            """;

    static final String CORRELATION_SUMMARY = """
            SELECT ROUND(CORR(vx.value, vy.value)::numeric, 4) AS coefficient,
                   COUNT(*)                                     AS samples
            FROM readings r
            %s
            %s
            WHERE %s
            """;

    static final String COUNT_READINGS = "SELECT COUNT(*) FROM readings r WHERE %s";

    static final String READINGS_PAGE = """
            WITH page AS (
                SELECT r.reading_id
                FROM readings r
                WHERE %s
                ORDER BY r.time_stamp DESC, r.sensor_id
                LIMIT :limit OFFSET :offset
            )
            SELECT r.reading_id, r.sensor_id, s.location_name, s.site_type, r.time_stamp, r.status,
                   v.metric_code, v.value, v.data_quality
            FROM page p
            JOIN readings r ON r.reading_id = p.reading_id
            JOIN sensors s ON s.sensor_id = r.sensor_id
            JOIN reading_metric_values v ON v.reading_id = r.reading_id
            ORDER BY r.time_stamp DESC, r.sensor_id
            """;

    private DashboardSql() {
    }
}
