-- Normalised readings: one row per sensor visit, with its measurements split by subject.

CREATE TABLE import_batches (
    import_id       UUID          PRIMARY KEY,
    source_type     VARCHAR(10)   NOT NULL CHECK (source_type IN ('FILE', 'URL')),
    source_name     TEXT          NOT NULL,
    requested_by    VARCHAR(50)   NOT NULL,
    status          VARCHAR(30)   NOT NULL CHECK (status IN ('SUCCEEDED', 'COMPLETED_WITH_ERRORS', 'FAILED')),
    rows_read       INTEGER       NOT NULL DEFAULT 0 CHECK (rows_read >= 0),
    rows_inserted   INTEGER       NOT NULL DEFAULT 0 CHECK (rows_inserted >= 0),
    rows_duplicate  INTEGER       NOT NULL DEFAULT 0 CHECK (rows_duplicate >= 0),
    rows_rejected   INTEGER       NOT NULL DEFAULT 0 CHECK (rows_rejected >= 0),
    failure_reason  TEXT,
    started_at      TIMESTAMPTZ   NOT NULL,
    finished_at     TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_import_batches_started_at ON import_batches (started_at DESC);

CREATE TABLE readings (
    reading_id  UUID          PRIMARY KEY,
    sensor_id   VARCHAR(40)   NOT NULL REFERENCES sensors (sensor_id),
    import_id   UUID          REFERENCES import_batches (import_id) ON DELETE SET NULL,
    time_stamp  TIMESTAMPTZ   NOT NULL,
    latitude    NUMERIC(9,6)  NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude   NUMERIC(9,6)  NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    status      VARCHAR(20)   NOT NULL CHECK (status IN ('OK', 'CHECK_CAL', 'FAULT')),
    CONSTRAINT uq_readings_sensor_time UNIQUE (sensor_id, time_stamp)
);

CREATE INDEX idx_readings_time_stamp ON readings (time_stamp);
CREATE INDEX idx_readings_import_id ON readings (import_id);

CREATE TABLE pollutant_measurements (
    reading_id      UUID           NOT NULL REFERENCES readings (reading_id) ON DELETE CASCADE,
    pollutant_code  VARCHAR(10)    NOT NULL REFERENCES pollutants (pollutant_code),
    value           NUMERIC(10,3)  NOT NULL CHECK (value >= 0),
    data_quality    VARCHAR(20)    NOT NULL DEFAULT 'MEASURED'
                                   CHECK (data_quality IN ('MEASURED', 'ZERO_FILLED')),
    PRIMARY KEY (reading_id, pollutant_code)
);

CREATE INDEX idx_pollutant_measurements_code ON pollutant_measurements (pollutant_code);

CREATE TABLE weather_observations (
    reading_id     UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    temperature_c  NUMERIC(4,1)  NOT NULL,
    humidity_pct   NUMERIC(4,1)  NOT NULL CHECK (humidity_pct BETWEEN 0 AND 100),
    pressure_hpa   NUMERIC(6,1)  NOT NULL,
    wind_speed_ms  NUMERIC(4,1)  NOT NULL CHECK (wind_speed_ms >= 0),
    wind_dir       VARCHAR(3)    NOT NULL CHECK (wind_dir IN (
                       'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                       'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'))
);

CREATE TABLE traffic_counts (
    reading_id             UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    vehicle_count_15min    INTEGER       NOT NULL CHECK (vehicle_count_15min >= 0),
    avg_vehicle_speed_kmh  NUMERIC(5,1)  NOT NULL CHECK (avg_vehicle_speed_kmh >= 0)
);

CREATE TABLE device_health (
    reading_id  UUID          PRIMARY KEY REFERENCES readings (reading_id) ON DELETE CASCADE,
    battery_v   NUMERIC(4,2)  NOT NULL,
    signal_dbm  SMALLINT      NOT NULL
);
