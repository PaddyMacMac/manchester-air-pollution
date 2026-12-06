-- Reporting views used by the dashboard queries.

-- Every numeric variable of a reading as (reading_id, metric_code, value) rows, so the dashboard
-- can chart any variable with the same parameterised SQL. Metric codes match the Metric enum.
CREATE VIEW reading_metric_values AS
SELECT pm.reading_id, pm.pollutant_code AS metric_code, pm.value::numeric AS value, pm.data_quality::text AS data_quality
FROM pollutant_measurements pm
UNION ALL
SELECT w.reading_id, v.metric_code, v.value, 'MEASURED'
FROM weather_observations w
CROSS JOIN LATERAL (VALUES
    ('TEMPERATURE', w.temperature_c::numeric),
    ('HUMIDITY',    w.humidity_pct::numeric),
    ('PRESSURE',    w.pressure_hpa::numeric),
    ('WIND_SPEED',  w.wind_speed_ms::numeric)
) AS v (metric_code, value)
UNION ALL
SELECT t.reading_id, v.metric_code, v.value, 'MEASURED'
FROM traffic_counts t
CROSS JOIN LATERAL (VALUES
    ('VEHICLE_COUNT', t.vehicle_count_15min::numeric),
    ('VEHICLE_SPEED', t.avg_vehicle_speed_kmh::numeric)
) AS v (metric_code, value)
UNION ALL
SELECT d.reading_id, v.metric_code, v.value, 'MEASURED'
FROM device_health d
CROSS JOIN LATERAL (VALUES
    ('BATTERY', d.battery_v::numeric),
    ('SIGNAL',  d.signal_dbm::numeric)
) AS v (metric_code, value);

-- The original one-row-per-reading layout of the AQMesh and VivaCity export, rebuilt from the normalised
-- tables. Handy for ad-hoc SQL and exports; the application itself queries the tables directly.
CREATE VIEW readings_flat AS
SELECT r.reading_id                                                       AS guid,
       r.sensor_id,
       s.location_name,
       r.time_stamp,
       r.latitude                                                         AS lat,
       r.longitude                                                        AS long,
       s.site_type,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'CO2')             AS co2_ppm,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'O3')              AS o3_ugm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'NO')              AS no_ugm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'NO2')             AS no2_ugm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'NOx')             AS nox_ugm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'CO')              AS co_mgm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'PM2_5')           AS pm2_5_ugm3,
       MAX(pm.value) FILTER (WHERE pm.pollutant_code = 'PM10')            AS pm10_ugm3,
       w.temperature_c,
       w.humidity_pct,
       w.pressure_hpa,
       w.wind_speed_ms,
       w.wind_dir,
       t.vehicle_count_15min,
       t.avg_vehicle_speed_kmh,
       d.battery_v,
       d.signal_dbm,
       r.status,
       COALESCE(NULLIF(CONCAT_WS(';',
           STRING_AGG(pm.pollutant_code || '_ZERO_FILLED', ';' ORDER BY pm.pollutant_code)
               FILTER (WHERE pm.data_quality = 'ZERO_FILLED'),
           CASE WHEN r.status <> 'OK' THEN 'SENSOR_' || r.status END), ''), 'PASS') AS qc_flag
FROM readings r
JOIN sensors s                ON s.sensor_id = r.sensor_id
JOIN pollutant_measurements pm ON pm.reading_id = r.reading_id
JOIN weather_observations w   ON w.reading_id = r.reading_id
JOIN traffic_counts t         ON t.reading_id = r.reading_id
JOIN device_health d          ON d.reading_id = r.reading_id
GROUP BY r.reading_id, s.sensor_id, w.reading_id, t.reading_id, d.reading_id;
