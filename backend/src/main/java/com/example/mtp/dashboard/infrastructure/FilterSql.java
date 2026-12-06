package com.example.mtp.dashboard.infrastructure;

import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.ReadingFilter;
import com.example.mtp.dashboard.ValueFilter;
import com.example.mtp.shared.jdbc.SqlValues;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Translates a {@link ReadingFilter} into a WHERE clause over {@code readings r} plus its named
 * parameters. Only fixed SQL fragments are concatenated; every user value is a bound parameter.
 */
record FilterSql(String where, Map<String, Object> params) {

    FilterSql {
        params = Map.copyOf(params);
    }

    static FilterSql of(ReadingFilter filter) {
        var clauses = new ArrayList<String>();
        var params = new HashMap<String, Object>();
        if (filter.from() != null) {
            clauses.add("r.time_stamp >= :from");
            params.put("from", SqlValues.timestamp(filter.from()));
        }
        if (filter.to() != null) {
            clauses.add("r.time_stamp <= :to");
            params.put("to", SqlValues.timestamp(filter.to()));
        }
        if (!filter.allSensors()) {
            clauses.add("r.sensor_id IN (:sensorIds)");
            params.put("sensorIds", List.copyOf(filter.sensorIds()));
        }
        if (!filter.includeFlagged()) {
            clauses.add("r.status = 'OK'");
        }
        return new FilterSql(clauses.isEmpty() ? "TRUE" : String.join(" AND ", clauses), params);
    }

    /**
     * JOIN of {@code reading_metric_values} under {@code alias} for one metric, honouring the
     * filter's zero-filled setting. The metric code is bound as {@code :<alias>Metric}.
     */
    static String metricJoin(String alias, ReadingFilter filter) {
        var join = "JOIN reading_metric_values " + alias + " ON " + alias + ".reading_id = r.reading_id"
                + " AND " + alias + ".metric_code = :" + alias + "Metric";
        return filter.includeZeroFilled() ? join : join + " AND " + alias + ".data_quality = 'MEASURED'";
    }

    /** These parameters plus the metric code bound for {@link #metricJoin}. */
    FilterSql withMetric(String alias, Metric metric) {
        var merged = new HashMap<>(params);
        merged.put(alias + "Metric", metric.storageCode());
        return new FilterSql(where, merged);
    }

    /**
     * These conditions plus one on a variable's value: the reading must hold a counted value of the
     * metric inside the range. Open bounds add no condition.
     */
    FilterSql and(ValueFilter value, ReadingFilter filter) {
        return switch (value) {
            case ValueFilter.NoValueFilter() -> this;
            case ValueFilter.Within(var metric, var range) -> {
                var condition = new StringBuilder("EXISTS (SELECT 1 FROM reading_metric_values lv"
                        + " WHERE lv.reading_id = r.reading_id AND lv.metric_code = :levelMetric");
                var merged = new HashMap<>(params);
                merged.put("levelMetric", metric.storageCode());
                if (!filter.includeZeroFilled()) {
                    condition.append(" AND lv.data_quality = 'MEASURED'");
                }
                if (range.hasLowerBound()) {
                    condition.append(" AND lv.value > :levelAbove");
                    merged.put("levelAbove", BigDecimal.valueOf(range.above()));
                }
                if (range.hasUpperBound()) {
                    condition.append(" AND lv.value <= :levelAtMost");
                    merged.put("levelAtMost", BigDecimal.valueOf(range.atMost()));
                }
                yield new FilterSql(where + " AND " + condition.append(')'), merged);
            }
        };
    }

    FilterSql with(String name, Object value) {
        var merged = new HashMap<>(params);
        merged.put(name, value);
        return new FilterSql(where, merged);
    }
}
