-- Readings per health level for every graded pollutant, under both guides the dashboard offers.
--
--   psql -h localhost -U mtp -d mtp -f database/queries/health-levels.sql
--
-- The limits and the boundary rule are the application's (HealthGuide.java): safe up to and including
-- safe_up_to, warning up to and including warning_up_to, high above it. The guides define their
-- figures for 1-, 8- or 24-hour averages, so grading single readings is indicative.

WITH limits (guide, pollutant_code, safe_up_to, warning_up_to, averaging) AS (
    VALUES
        ('WHO_2021', 'O3',    100, 120, '8-hour mean'),
        ('WHO_2021', 'NO2',    25,  50, '24-hour mean'),
        ('WHO_2021', 'CO',      4,   7, '24-hour mean'),
        ('WHO_2021', 'PM2_5',  15,  25, '24-hour mean'),
        ('WHO_2021', 'PM10',   45,  50, '24-hour mean'),
        ('UK_DAQI',  'O3',    100, 160, '8-hour running mean'),
        ('UK_DAQI',  'NO2',   200, 400, '1-hour mean'),
        ('UK_DAQI',  'PM2_5',  35,  53, '24-hour mean'),
        ('UK_DAQI',  'PM10',   50,  75, '24-hour mean')
)
SELECT l.guide,
       l.pollutant_code,
       COUNT(*) FILTER (WHERE m.value <= l.safe_up_to)                              AS safe,
       COUNT(*) FILTER (WHERE m.value > l.safe_up_to AND m.value <= l.warning_up_to) AS warning,
       COUNT(*) FILTER (WHERE m.value > l.warning_up_to)                            AS high,
       ROUND(AVG(m.value), 1)                                                       AS average,
       l.averaging
FROM limits l
JOIN pollutant_measurements m ON m.pollutant_code = l.pollutant_code
GROUP BY l.guide, l.pollutant_code, l.averaging
ORDER BY l.guide DESC, l.pollutant_code;
