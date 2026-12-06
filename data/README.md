# Sample data

Readings from ten monitoring sites in Manchester and Salford: the export of **2 December 2026**
(100 readings, 06:06 to 21:10 UTC), and a month that ends with it. Each site has two devices:

- an **AQMesh** air-quality pod: CO₂, ozone, NO, NO₂, NOx, CO, PM2.5 and PM10, the weather
  (temperature, humidity, pressure, wind speed and direction), and the pod's battery voltage,
  signal strength and status;
- a **VivaCity** traffic sensor: vehicles per 15 minutes and their average speed.

Each row holds the AQMesh pod's reading with the VivaCity figures for the same site and 15 minutes.
`sensor_id` names the site, so both devices' figures share it.

| File | Contents |
|---|---|
| `aqmesh_vivacity_manchester_2026-12-02.csv` | The raw export: 25 columns |
| `aqmesh_vivacity_manchester_2026-12-02_cleaned.csv` | The cleaned export: 26 columns, with `qc_flag` added and the five ozone placeholders replaced by `0.0` |
| `generate_month.py` | Writes the sample month (7,120 readings, cleaned layout, see below) to `backend/src/main/resources/sample-data/` and `frontend/src/api/demo/month-readings.csv` |

Both export files import to identical rows. The importer applies the same cleaning rules to the raw
file, so the second import of either reports 100 duplicates. The tests use the export, because its
figures are small enough to check by hand.

## The sample month

One day is too little for the dashboard's date ranges, daily and weekly averages and hour-of-day
grid, so the app and the static version load a month instead: hourly readings for the ten
sites from 3 November 2026 00:00 to 2 December 05:59, followed by the 2 December export unchanged.
Importing the export after the month therefore stores nothing new, as long as the month keeps its
own dates. The app and the browser-only version move the month by whole days so that it ends on the
day it is loaded (times of day stay the same); set `MTP_SAMPLE_DATA_ENDS_TODAY=false` to keep the
dates in the file.

The hourly readings are **generated, not measured**. `python3 data/generate_month.py` writes them from
a fixed seed, so the file is the same every time, following the export's patterns:

- traffic peaks at 07:00–09:00 and 16:00–18:00 on weekdays, with quieter weekends;
- nitrogen dioxide rises with traffic and still air, and ozone falls where NO₂ is high, at times to
  the placeholder that is stored as a zero-filled `0.0` (227 readings);
- a cold, still, foggy spell from 18 to 24 November traps pollution: NO₂ reaches 155 µg/m³ on
  Princess Road on the morning of 19 November;
- Bonfire Night (5 November) and the weekend displays after it lift PM2.5 to 131 µg/m³, so the UK
  index finds 34 warning and 64 high PM2.5 readings;
- pods drift in battery voltage and signal strength, and four of them ask for a calibration check
  (22 `CHECK_CAL` readings in the month).

Over the month, NO₂ averages 35.9 µg/m³: 2,409 safe, 3,415 warning and 1,296 high readings under the
WHO 2021 guidelines.

## Known data-quality points in the export

- **Ozone placeholders:** five readings carry the placeholder `2` (lines 23, 27, 29, 78 and 83 of the
  raw file). They are stored as `0.0`, marked `ZERO_FILLED`, and can be hidden on the dashboard.
- **`CHECK_CAL`:** seven readings come from AQMesh pods that asked for a calibration check (lines 14, 18,
  41, 60, 83, 89 and 93). They are stored and flagged, and can also be hidden.
- **Air pressure** differs by up to about 20 hPa between pods read minutes apart. The values are
  well-formed but suggest noisy pressure sensors in the pods.

## The ten sites

| Site (`sensor_id`) | Location | Site type |
|---|---|---|
| MCR-001 | Oxford Road / Whitworth Park | urban_roadside |
| MCR-002 | Piccadilly Gardens | urban_centre |
| MCR-003 | Mancunian Way / Chester Road | urban_roadside |
| MCR-004 | Deansgate / Peter Street | urban_centre |
| MCR-005 | Chorlton Road / Barlow Moor Road | suburban_roadside |
| MCR-006 | Regent Road, Salford | urban_roadside |
| MCR-007 | Princess Road / Moss Side | urban_roadside |
| MCR-008 | A6 Stockport Road, Levenshulme | suburban_roadside |
| MCR-009 | Trafford Road / MediaCityUK | urban_background |
| MCR-010 | Wilmslow Road, Fallowfield | suburban_roadside |
