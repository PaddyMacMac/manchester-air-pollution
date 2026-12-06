-- One row per location: readings, the averages of the main air pollutants with their level under
-- the WHO 2021 guidelines, and traffic. Highest nitrogen dioxide first, as on the dashboard.
--
--   psql -h localhost -U mtp -d mtp -f database/queries/location-summary.sql

WITH per_location AS (
    SELECT s.sensor_id,
           s.location_name,
           s.site_type,
           COUNT(DISTINCT r.reading_id)                                  AS readings,
           AVG(m.value) FILTER (WHERE m.pollutant_code = 'NO2')          AS no2,
           AVG(m.value) FILTER (WHERE m.pollutant_code = 'PM2_5')        AS pm2_5,
           MAX(m.value) FILTER (WHERE m.pollutant_code = 'NO2')          AS no2_peak
    FROM sensors s
    JOIN readings r               ON r.sensor_id = s.sensor_id
    JOIN pollutant_measurements m ON m.reading_id = r.reading_id
    GROUP BY s.sensor_id, s.location_name, s.site_type
),
traffic AS (
    SELECT r.sensor_id, AVG(t.vehicle_count_15min) AS vehicles
    FROM readings r
    JOIN traffic_counts t ON t.reading_id = r.reading_id
    GROUP BY r.sensor_id
)
SELECT p.sensor_id,
       p.location_name,
       p.site_type,
       p.readings,
       ROUND(p.no2, 1)                                                         AS no2_average,
       CASE WHEN p.no2 <= 25 THEN 'SAFE' WHEN p.no2 <= 50 THEN 'WARNING' ELSE 'HIGH' END AS no2_level,
       ROUND(p.no2_peak, 1)                                                    AS no2_peak,
       ROUND(p.pm2_5, 1)                                                       AS pm2_5_average,
       CASE WHEN p.pm2_5 <= 15 THEN 'SAFE' WHEN p.pm2_5 <= 25 THEN 'WARNING' ELSE 'HIGH' END AS pm2_5_level,
       ROUND(t.vehicles)                                                       AS vehicles_per_15_minutes
FROM per_location p
JOIN traffic t ON t.sensor_id = p.sensor_id
ORDER BY p.no2 DESC, p.sensor_id;
