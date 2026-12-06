package com.example.mtp.importing.infrastructure.persistence;

import com.example.mtp.airquality.PollutantMeasurement;
import com.example.mtp.airquality.Reading;
import com.example.mtp.airquality.Sensor;
import com.example.mtp.importing.ImportFailure;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.ImportSummary;
import com.example.mtp.importing.SourceType;
import com.example.mtp.importing.application.ImportBatch;
import com.example.mtp.importing.application.ImportBatchRepository;
import com.example.mtp.importing.application.ImportHistoryQueries;
import com.example.mtp.importing.application.StoreOutcome;
import com.example.mtp.shared.jdbc.SqlValues;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Writes import batches into the normalised tables and reads the import history. */
@Repository
@RequiredArgsConstructor
public class JdbcImportBatchRepository implements ImportBatchRepository, ImportHistoryQueries {

    private static final String INSERT_BATCH = """
            INSERT INTO import_batches (import_id, source_type, source_name, requested_by, status,
                                        rows_read, rows_rejected, failure_reason, started_at, finished_at)
            VALUES (:importId, :sourceType, :sourceName, :requestedBy, :status,
                    :rowsRead, :rowsRejected, :failureReason, :startedAt, :finishedAt)
            """;

    private static final String UPDATE_BATCH_COUNTS = """
            UPDATE import_batches
            SET rows_inserted = :inserted, rows_duplicate = :duplicates
            WHERE import_id = :importId
            """;

    private static final String UPSERT_SENSOR = """
            INSERT INTO sensors (sensor_id, location_name, site_type)
            VALUES (:sensorId, :locationName, :siteType)
            ON CONFLICT (sensor_id) DO UPDATE
            SET location_name = EXCLUDED.location_name,
                site_type     = EXCLUDED.site_type,
                updated_at    = now()
            WHERE sensors.location_name IS DISTINCT FROM EXCLUDED.location_name
               OR sensors.site_type IS DISTINCT FROM EXCLUDED.site_type
            """;

    /** Skips readings whose guid, or whose sensor and timestamp, already exist. */
    private static final String INSERT_READING = """
            INSERT INTO readings (reading_id, sensor_id, import_id, time_stamp, latitude, longitude, status)
            VALUES (:readingId, :sensorId, :importId, :timestamp, :latitude, :longitude, :status)
            ON CONFLICT DO NOTHING
            """;

    private static final String SELECT_INSERTED_IDS = "SELECT reading_id FROM readings WHERE import_id = :importId";

    private static final String INSERT_MEASUREMENT = """
            INSERT INTO pollutant_measurements (reading_id, pollutant_code, value, data_quality)
            VALUES (:readingId, :pollutantCode, :value, :dataQuality)
            """;

    private static final String INSERT_WEATHER = """
            INSERT INTO weather_observations (reading_id, temperature_c, humidity_pct, pressure_hpa, wind_speed_ms, wind_dir)
            VALUES (:readingId, :temperature, :humidity, :pressure, :windSpeed, :windDirection)
            """;

    private static final String INSERT_TRAFFIC = """
            INSERT INTO traffic_counts (reading_id, vehicle_count_15min, avg_vehicle_speed_kmh)
            VALUES (:readingId, :vehicleCount, :averageSpeed)
            """;

    private static final String INSERT_DEVICE = """
            INSERT INTO device_health (reading_id, battery_v, signal_dbm)
            VALUES (:readingId, :battery, :signal)
            """;

    private static final String SELECT_RECENT = """
            SELECT import_id, source_type, source_name, requested_by, status,
                   rows_read, rows_inserted, rows_duplicate, rows_rejected, failure_reason,
                   started_at, finished_at
            FROM import_batches
            ORDER BY started_at DESC
            LIMIT :limit
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;
    private final JdbcClient jdbcClient;

    @Override
    @Transactional
    public StoreOutcome save(ImportBatch batch) {
        jdbcClient.sql(INSERT_BATCH)
                .paramSource(batchRow(batch.importId(), batch.sourceType(), batch.sourceName(), batch.requestedBy(),
                        batch.startedAt(), batch.finishedAt())
                        .addValue("status", batch.status().name())
                        .addValue("rowsRead", batch.rowsRead())
                        .addValue("rowsRejected", batch.rowsRejected())
                        .addValue("failureReason", null, Types.VARCHAR))
                .update();

        upsertSensors(batch.readings());
        var inserted = insertReadings(batch.importId(), batch.readings());
        insertDetails(inserted);

        var outcome = new StoreOutcome(inserted.size(), batch.readings().size() - inserted.size());
        jdbcClient.sql(UPDATE_BATCH_COUNTS)
                .param("importId", batch.importId())
                .param("inserted", outcome.inserted())
                .param("duplicates", outcome.duplicates())
                .update();
        return outcome;
    }

    @Override
    public void saveFailure(ImportFailure failure) {
        jdbcClient.sql(INSERT_BATCH)
                .paramSource(batchRow(failure.importId(), failure.sourceType(), failure.sourceName(),
                        failure.requestedBy(), failure.startedAt(), failure.finishedAt())
                        .addValue("status", ImportStatus.FAILED.name())
                        .addValue("rowsRead", 0)
                        .addValue("rowsRejected", 0)
                        .addValue("failureReason", failure.reason(), Types.VARCHAR))
                .update();
    }

    @Override
    public List<ImportSummary> findRecent(int limit) {
        return jdbcClient.sql(SELECT_RECENT)
                .param("limit", limit)
                .query((rs, _) -> toSummary(rs))
                .list();
    }

    @Override
    public boolean hasReadings() {
        return jdbcClient.sql("SELECT EXISTS (SELECT 1 FROM readings)").query(Boolean.class).single();
    }

    private void upsertSensors(List<Reading> readings) {
        var sensors = readings.stream()
                .map(Reading::sensor)
                .collect(Collectors.toMap(Sensor::sensorId, Function.identity(), (first, _) -> first, LinkedHashMap::new))
                .values();
        batch(UPSERT_SENSOR, sensors.stream()
                .map(sensor -> new MapSqlParameterSource()
                        .addValue("sensorId", sensor.sensorId())
                        .addValue("locationName", sensor.locationName())
                        .addValue("siteType", sensor.siteType().code()))
                .toList());
    }

    /**
     * Inserts the readings and returns those that were new. The batch's import id is unique, so the
     * rows carrying it are exactly the ones this call inserted; conflicting rows kept their original id.
     */
    private List<Reading> insertReadings(UUID importId, List<Reading> readings) {
        if (readings.isEmpty()) {
            return List.of();
        }
        batch(INSERT_READING, readings.stream()
                .map(reading -> new MapSqlParameterSource()
                        .addValue("readingId", reading.readingId())
                        .addValue("sensorId", reading.sensor().sensorId())
                        .addValue("importId", importId)
                        .addValue("timestamp", SqlValues.timestamp(reading.timestamp()))
                        .addValue("latitude", reading.position().latitude())
                        .addValue("longitude", reading.position().longitude())
                        .addValue("status", reading.status().name()))
                .toList());
        var insertedIds = new HashSet<>(jdbcClient.sql(SELECT_INSERTED_IDS)
                .param("importId", importId)
                .query(UUID.class)
                .list());
        return readings.stream().filter(reading -> insertedIds.contains(reading.readingId())).toList();
    }

    private void insertDetails(List<Reading> readings) {
        batch(INSERT_MEASUREMENT, readings.stream()
                .flatMap(reading -> reading.measurements().stream()
                        .map(measurement -> measurementParameters(reading.readingId(), measurement)))
                .toList());
        batch(INSERT_WEATHER, readings.stream()
                .map(reading -> new MapSqlParameterSource()
                        .addValue("readingId", reading.readingId())
                        .addValue("temperature", reading.weather().temperatureC())
                        .addValue("humidity", reading.weather().humidityPct())
                        .addValue("pressure", reading.weather().pressureHpa())
                        .addValue("windSpeed", reading.weather().windSpeedMs())
                        .addValue("windDirection", reading.weather().windDirection().name()))
                .toList());
        batch(INSERT_TRAFFIC, readings.stream()
                .map(reading -> new MapSqlParameterSource()
                        .addValue("readingId", reading.readingId())
                        .addValue("vehicleCount", reading.traffic().vehicleCount15Min())
                        .addValue("averageSpeed", reading.traffic().averageSpeedKmh()))
                .toList());
        batch(INSERT_DEVICE, readings.stream()
                .map(reading -> new MapSqlParameterSource()
                        .addValue("readingId", reading.readingId())
                        .addValue("battery", reading.device().batteryVolts())
                        .addValue("signal", reading.device().signalDbm()))
                .toList());
    }

    private void batch(String sql, List<? extends SqlParameterSource> rows) {
        if (!rows.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, rows.toArray(SqlParameterSource[]::new));
        }
    }

    private static MapSqlParameterSource measurementParameters(UUID readingId, PollutantMeasurement measurement) {
        return new MapSqlParameterSource()
                .addValue("readingId", readingId)
                .addValue("pollutantCode", measurement.pollutant().code())
                .addValue("value", measurement.value())
                .addValue("dataQuality", measurement.quality().name());
    }

    /** The columns every import_batches row has; callers add status, counts and failure reason. */
    private static MapSqlParameterSource batchRow(UUID importId, SourceType sourceType, String sourceName,
                                                 String requestedBy, Instant startedAt, Instant finishedAt) {
        return new MapSqlParameterSource()
                .addValue("importId", importId)
                .addValue("sourceType", sourceType.name())
                .addValue("sourceName", sourceName)
                .addValue("requestedBy", requestedBy)
                .addValue("startedAt", SqlValues.timestamp(startedAt))
                .addValue("finishedAt", SqlValues.timestamp(finishedAt));
    }

    private static ImportSummary toSummary(ResultSet rs) throws SQLException {
        return new ImportSummary(
                SqlValues.uuid(rs, "import_id"),
                SourceType.valueOf(rs.getString("source_type")),
                rs.getString("source_name"),
                rs.getString("requested_by"),
                ImportStatus.valueOf(rs.getString("status")),
                rs.getInt("rows_read"),
                rs.getInt("rows_inserted"),
                rs.getInt("rows_duplicate"),
                rs.getInt("rows_rejected"),
                rs.getString("failure_reason"),
                SqlValues.instant(rs, "started_at"),
                SqlValues.instant(rs, "finished_at"));
    }
}
