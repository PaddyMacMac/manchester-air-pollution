-- Reference data: monitoring sites, pollutant catalogue and dashboard users.

CREATE TABLE sensors (
    sensor_id      VARCHAR(40)   PRIMARY KEY,
    location_name  VARCHAR(200)  NOT NULL,
    site_type      VARCHAR(30)   NOT NULL,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE sensors IS 'One row per monitoring site (an AQMesh pod with a VivaCity sensor); location and site type are stored once here, not on every reading.';

CREATE TABLE pollutants (
    pollutant_code  VARCHAR(10)   PRIMARY KEY,
    pollutant_name  VARCHAR(100)  NOT NULL,
    unit            VARCHAR(10)   NOT NULL
);

INSERT INTO pollutants (pollutant_code, pollutant_name, unit) VALUES
    ('CO2',   'Carbon dioxide',                  'ppm'),
    ('O3',    'Ozone',                           'µg/m³'),
    ('NO',    'Nitric oxide',                    'µg/m³'),
    ('NO2',   'Nitrogen dioxide',                'µg/m³'),
    ('NOx',   'Nitrogen oxides (as NO₂)',        'µg/m³'),
    ('CO',    'Carbon monoxide',                 'mg/m³'),
    ('PM2_5', 'Fine particulate matter (PM2.5)', 'µg/m³'),
    ('PM10',  'Particulate matter (PM10)',       'µg/m³');

CREATE TABLE app_users (
    username       VARCHAR(50)   PRIMARY KEY,
    password_hash  VARCHAR(255)  NOT NULL,
    display_name   VARCHAR(100)  NOT NULL,
    role           VARCHAR(20)   NOT NULL CHECK (role IN ('ADMIN', 'ANALYST')),
    enabled        BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);
