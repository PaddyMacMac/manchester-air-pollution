-- Normalised tables for locations 1-3 only:
--   MCR-001 Oxford Road / Whitworth Park
--   MCR-002 Piccadilly Gardens
--   MCR-003 Mancunian Way / Chester Road
-- Built in their own schema (sensors_001_003) so the full normalised tables are not touched.
-- Step 3 of 3. Run AFTER 01-flat-readings-2026-12-02.sql (02 is not needed).
-- Query with e.g. SELECT * FROM sensors_001_003.readings;

BEGIN;

DROP SCHEMA IF EXISTS sensors_001_003 CASCADE;
CREATE SCHEMA sensors_001_003;
SET LOCAL search_path TO sensors_001_003, analysis;

-- 1. Sensors: location and site type stored once per sensor
CREATE TABLE sensors (
    sensor_id      VARCHAR(20)  PRIMARY KEY,
    location_name  TEXT         NOT NULL,
    site_type      VARCHAR(30)  NOT NULL
);

-- 2. Readings: one row per sensor visit
CREATE TABLE readings (
    reading_id  UUID          PRIMARY KEY,
    sensor_id   VARCHAR(20)   NOT NULL REFERENCES sensors (sensor_id),
    time_stamp  TIMESTAMPTZ   NOT NULL,
    lat         NUMERIC(9,6)  NOT NULL CHECK (lat BETWEEN -90 AND 90),
    long        NUMERIC(9,6)  NOT NULL CHECK (long BETWEEN -180 AND 180),
    status      VARCHAR(20)   NOT NULL CHECK (status IN ('OK','CHECK_CAL')),
    UNIQUE (sensor_id, time_stamp)
);

-- 3. Pollutants: names and units (previously baked into column names)
CREATE TABLE pollutants (
    pollutant_code  VARCHAR(10)  PRIMARY KEY,
    pollutant_name  TEXT         NOT NULL,
    unit            VARCHAR(10)  NOT NULL
);

-- 4. Pollutant measurements: one row per reading per pollutant
CREATE TABLE pollutant_measurements (
    reading_id      UUID           NOT NULL REFERENCES readings (reading_id) ON DELETE CASCADE,
    pollutant_code  VARCHAR(10)    NOT NULL REFERENCES pollutants (pollutant_code),
    value           NUMERIC(7,2)   NOT NULL,
    data_quality    VARCHAR(20)    NOT NULL DEFAULT 'MEASURED'
                                   CHECK (data_quality IN ('MEASURED','ZERO_FILLED')),
    PRIMARY KEY (reading_id, pollutant_code)
);

-- 5. Weather at the time of each reading
CREATE TABLE weather_observations (
    reading_id     UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    temperature_c  NUMERIC(4,1)  NOT NULL,
    humidity_pct   NUMERIC(4,1)  NOT NULL CHECK (humidity_pct BETWEEN 0 AND 100),
    pressure_hpa   NUMERIC(6,1)  NOT NULL,
    wind_speed_ms  NUMERIC(4,1)  NOT NULL CHECK (wind_speed_ms >= 0),
    wind_dir       VARCHAR(2)    NOT NULL CHECK (wind_dir IN ('N','NE','E','SE','S','SW','W','NW'))
);

-- 6. Traffic in the 15 minutes around each reading
CREATE TABLE traffic_counts (
    reading_id             UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    vehicle_count_15min    INTEGER       NOT NULL CHECK (vehicle_count_15min >= 0),
    avg_vehicle_speed_kmh  NUMERIC(5,1)  NOT NULL
);

-- 7. Device health at each reading
CREATE TABLE device_health (
    reading_id  UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    battery_v   NUMERIC(4,2)  NOT NULL,
    signal_dbm  SMALLINT      NOT NULL
);

-- Populate from the flat table
INSERT INTO sensors (sensor_id, location_name, site_type)
SELECT DISTINCT sensor_id, location_name, site_type
FROM analysis.air_pollution_readings
WHERE sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

INSERT INTO readings (reading_id, sensor_id, time_stamp, lat, long, status)
SELECT guid, sensor_id, time_stamp, lat, long, status
FROM analysis.air_pollution_readings
WHERE sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

INSERT INTO pollutants (pollutant_code, pollutant_name, unit) VALUES
    ('CO2',   'Carbon dioxide',             'ppm'),
    ('O3',    'Ozone',                      'ug/m3'),
    ('NO',    'Nitric oxide',               'ug/m3'),
    ('NO2',   'Nitrogen dioxide',           'ug/m3'),
    ('NOx',   'Nitrogen oxides (as NO2)',   'ug/m3'),
    ('CO',    'Carbon monoxide',            'mg/m3'),
    ('PM2_5', 'Particulate matter <2.5um',  'ug/m3'),
    ('PM10',  'Particulate matter <10um',   'ug/m3');

INSERT INTO pollutant_measurements (reading_id, pollutant_code, value, data_quality)
SELECT t.guid, p.code, p.val,
       CASE WHEN p.code = 'O3' AND t.qc_flag LIKE '%O3_ZERO_FILLED%'
            THEN 'ZERO_FILLED' ELSE 'MEASURED' END
FROM analysis.air_pollution_readings t
CROSS JOIN LATERAL (VALUES
    ('CO2',   t.co2_ppm),
    ('O3',    t.o3_ugm3),
    ('NO',    t.no_ugm3),
    ('NO2',   t.no2_ugm3),
    ('NOx',   t.nox_ugm3),
    ('CO',    t.co_mgm3),
    ('PM2_5', t.pm2_5_ugm3),
    ('PM10',  t.pm10_ugm3)
) AS p(code, val)
WHERE t.sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

INSERT INTO weather_observations
SELECT guid, temperature_c, humidity_pct, pressure_hpa, wind_speed_ms, wind_dir
FROM analysis.air_pollution_readings
WHERE sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

INSERT INTO traffic_counts
SELECT guid, vehicle_count_15min, avg_vehicle_speed_kmh
FROM analysis.air_pollution_readings
WHERE sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

INSERT INTO device_health
SELECT guid, battery_v, signal_dbm
FROM analysis.air_pollution_readings
WHERE sensor_id IN ('MCR-001', 'MCR-002', 'MCR-003');

CREATE INDEX idx_pollutant_measurements_code ON pollutant_measurements (pollutant_code);

-- Convenience view: rebuilds the original flat layout from the normalised tables
CREATE VIEW readings_flat AS
SELECT r.reading_id AS guid, r.sensor_id, s.location_name, r.time_stamp, r.lat, r.long, s.site_type,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'CO2')   AS co2_ppm,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'O3')    AS o3_ugm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'NO')    AS no_ugm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'NO2')   AS no2_ugm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'NOx')   AS nox_ugm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'CO')    AS co_mgm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'PM2_5') AS pm2_5_ugm3,
       MAX(m.value) FILTER (WHERE m.pollutant_code = 'PM10')  AS pm10_ugm3,
       w.temperature_c, w.humidity_pct, w.pressure_hpa, w.wind_speed_ms, w.wind_dir,
       t.vehicle_count_15min, t.avg_vehicle_speed_kmh,
       d.battery_v, d.signal_dbm, r.status,
       COALESCE(NULLIF(CONCAT_WS(';',
           CASE WHEN BOOL_OR(m.data_quality = 'ZERO_FILLED') THEN 'O3_ZERO_FILLED' END,
           CASE WHEN r.status = 'CHECK_CAL' THEN 'SENSOR_CHECK_CAL' END), ''), 'PASS') AS qc_flag
FROM readings r
JOIN sensors s                ON s.sensor_id  = r.sensor_id
JOIN pollutant_measurements m ON m.reading_id = r.reading_id
JOIN weather_observations w   ON w.reading_id = r.reading_id
JOIN traffic_counts t         ON t.reading_id = r.reading_id
JOIN device_health d          ON d.reading_id = r.reading_id
GROUP BY r.reading_id, s.sensor_id, w.reading_id, t.reading_id, d.reading_id;

COMMIT;
