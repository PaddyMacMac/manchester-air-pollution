-- Three data-quality checks on the stored readings.
--
--   psql -h localhost -U mtp -d mtp -f database/queries/data-quality.sql

-- 1. Readings from sensors that asked for a calibration check (status other than OK).
SELECT r.sensor_id,
       s.location_name,
       r.status,
       COUNT(*) AS readings
FROM readings r
JOIN sensors s ON s.sensor_id = r.sensor_id
WHERE r.status <> 'OK'
GROUP BY r.sensor_id, s.location_name, r.status
ORDER BY readings DESC, r.sensor_id;

-- 2. Values that were sensor placeholders, stored as 0.0 during cleaning.
SELECT pollutant_code,
       COUNT(*) AS zero_filled_values
FROM pollutant_measurements
WHERE data_quality = 'ZERO_FILLED'
GROUP BY pollutant_code
ORDER BY pollutant_code;

-- 3. The latest imports: what came in, from where, and what was stored or skipped.
SELECT started_at,
       source_type,
       source_name,
       requested_by,
       status,
       rows_read,
       rows_inserted,
       rows_duplicate,
       rows_rejected
FROM import_batches
ORDER BY started_at DESC
LIMIT 20;
