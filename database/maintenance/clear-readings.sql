-- Deletes every stored reading, sensor and import, and keeps the user accounts and the pollutant
-- list. Use it to start again with an empty dashboard without recreating the database.
--
--   psql -h localhost -U mtp -d mtp -f database/maintenance/clear-readings.sql
--
-- This cannot be undone: take a backup first (see database/README.md). With the dev profile the
-- next start-up imports the sample export again, because the database is empty.

\set ON_ERROR_STOP on

BEGIN;

TRUNCATE pollutant_measurements, weather_observations, traffic_counts, device_health,
         readings, import_batches, sensors;

COMMIT;

SELECT (SELECT COUNT(*) FROM readings)   AS readings_left,
       (SELECT COUNT(*) FROM app_users)  AS users_kept,
       (SELECT COUNT(*) FROM pollutants) AS pollutants_kept;
