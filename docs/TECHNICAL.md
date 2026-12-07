<img src="../frontend/public/favicon.svg" alt="" width="88" height="88">

# Manchester Air Pollution Tracker: technical guide

Air quality from AQMesh pods and traffic from VivaCity sensors at Manchester's roadsides: upload or
link CSV exports, store them in a normalised PostgreSQL schema, and explore them in a React dashboard
by date, location and variable, with every pollutant graded safe, warning or high.

![The Manchester Air Pollution Tracker dashboard](screenshots/dashboard.png)

The repository ships with **a month of readings from ten sites** across Manchester and Salford
(7,120 readings), each site with an AQMesh pod for air quality and weather and a VivaCity sensor for
traffic (see [Data sources](#data-sources)). The app loads it on its first start, dated so that it ends
that day, and keeps it; the static version dates it afresh on every visit. Every chart, date range and
time interval has data to show.

**How to run it:** see the [README](../README.md).

The screens use the full name, Manchester Air Pollution Tracker. The code keeps the identifier
`manchester_air_pollution`: the Maven artifact, the jar, the IntelliJ project and the zip.

**Just want to show it?** The [static JavaScript version](#static-javascript-version-cpanel-and-github-pages)
is the whole dashboard as an ordinary Vite site that runs in the browser on the sample month, with no
Java, database or server. Double-click its `index.html` to try it, then upload it to cPanel or GitHub
Pages.

Built by [clairetech.uk](https://clairetech.uk).

## Contents

- [Features](#features)
- [Data sources](#data-sources)
- [Technology](#technology)
- [Health levels](#health-levels)
- [Opening the project in IntelliJ IDEA](#opening-the-project-in-intellij-idea)
- [Architecture](#architecture)
- [Data model](#data-model)
- [How a CSV is imported](#how-a-csv-is-imported)
- [Database scripts](#database-scripts)
- [REST API](#rest-api)
- [Configuration](#configuration)
- [Testing](#testing)
- [Static JavaScript version (cPanel and GitHub Pages)](#static-javascript-version-cpanel-and-github-pages)
- [Security notes](#security-notes)
- [Project layout](#project-layout)

## Features

**Import**
- Upload a `.csv` file (drag and drop, up to 20 MB) or give a public `http(s)` URL that the server downloads.
- Every line is validated, and every problem on it is reported with its line number.
- Cleaning happens on the way in: the ozone placeholder `2` becomes `0.0` marked *zero-filled*, and
  `qc_flag` tokens from already-cleaned files are honoured. The raw export and the cleaned export
  load to identical rows.
- Readings already stored (same `guid`, or same sensor and timestamp) are skipped and counted, so
  re-importing a file is safe.
- Import history shows who imported what, with counts and failure reasons.

**Search and filter**
- One *Search and filter* panel scopes the dashboard and the readings table alike, in the order
  what, where, when. On the dashboard it sits at the top of the card of sites over time, under the
  section's heading, so the fields sit next to the first chart they change; a line under *Is the
  air safe?* says what they are set to and has a button that leads to them. On the readings page
  it is a card of its own above the table:
  - **Environmental variable:** 8 pollutants and 4 weather variables from AQMesh, 2 traffic variables
    from VivaCity, and 2 for the AQMesh pods' health.
  - **Location:** a search box over a list prefilled with every site. Type part of a place, a
    site id or a site type, then tick locations or take every match at once.
  - **Date range:** From and To in UK time, prefilled with the first and last reading in the data,
    plus quick ranges (all data, 24 hours, 7 days, 30 days) counted back from the newest reading.
  - **Health guide**, the dashboard's **time interval** (*Automatic* by default: every reading
    over two days or less, hourly averages up to ten days, daily averages up to three months, weekly
    beyond; or a fixed one: every reading, or hourly, daily, weekly or monthly averages), and switches to leave out `CHECK_CAL` readings or zero-filled values.
- On the readings page, the variable also filters the rows by **health level** (safe, warning or
  high). The server does the filtering, so paging stays correct.
- Once the panel has scrolled away, a slim bar under the navbar keeps the variable at hand beside
  the charts, sums up the locations, dates and guide, and has a button back to all the filters.

![Search and filter: the location search open on "road", with the From and To dates prefilled](screenshots/search.png)

**Dashboard**
- Says what it is for at the top, then a four-step *How to use this dashboard* guide, and groups the
  charts under the questions they answer: *Is the air safe?*, *How has each site changed over
  time?*, *When and where is it worst?* and *What goes with higher …?*
- **Safe, warning and high levels** in green, amber and red, always with an icon and the word, from the
  WHO 2021 guidelines or the UK Daily Air Quality Index (see [Health levels](#health-levels)).
- An *Air quality level* card with the level of the average and the readings in each level, then
  tiles for readings, time covered, the peak (where and when), locations above the safe level,
  calibration checks and zero-filled values.
- Each variable over time, two ways, with a switch on the chart. *All sites*: a small chart for every
  site, highest average first, all on the same scale and each headed by its name, sensor, average and
  level; selecting one opens it on its own. *One site*: a *Site* list on the chart itself (highest
  average first, each with its average and level) picks the site; its latest, average and highest
  reading and its number of readings sit above the chart, and up to 40 points are marked in the
  colour of their level. Both draw tinted level bands and a dashed line for the average of all
  sites. Then the average by location, an hour-of-day grid per site type, and a correlation scatter
  plot against any second variable with Pearson's *r* and a trend line. *r* uses every matching
  reading; the plot shows an even sample of at most 1,000 of them, spread over the period.
- A **sensor map** on OpenStreetMap (Leaflet) that you can pan and zoom. Each sensor's circle shows
  its *latest* reading, or the period's *average*, in the colour and mark of its level. A click opens
  the sensor's latest value and time, average, peak and count. Sensors are named, then Manchester
  landmarks for orientation, wherever a name fits beside, above or below its marker without
  covering another name, a marker or the map's buttons; a name with no room is left out, and its
  marker still names itself when selected. On a phone the names are shortened (Rd, Gdns) and the
  landmarks keep their diamonds without names. When the street tiles cannot load (offline, or the
  hosted preview), the sensors and landmarks still show on a plain grid.

  ![The sensor map with Princess Road's popup open: latest 25.0 µg/m³ at 21:01, safe; average 39.2 µg/m³ over the month, warning](screenshots/map.png)
- Every chart has a table view, and the readings page marks values above the safe level.
- Bootstrap components throughout (React-Bootstrap), styled by a small theme of Bootstrap variables:
  bright and glossy: glass cards with a white sheen on an airy aqua-and-white page, glossy icon tiles,
  and buttons that all share one look (a white glossy face with deep-teal text, turning pale aqua
  when chosen); a Manchester illustration on the dashboard; a logo that draws Manchester's M as a
  line chart of readings, set beside the name on the sign-in page at every screen size; and icons
  on every page, card and button. Every text colour is at least 4.5:1 against its background.
  Cards respond to the pointer and to keyboard focus, and turn solid white for people who ask their
  system for less transparency.
- Laid out for phones, tablets and desktops: text wraps inside its box, headings break into lines of
  even length, the filter fields sit four to a row on a wide screen and two on a tablet, and every
  icon sits in line with the first line of its heading or label. On a phone the readings table
  folds each reading's place in under its time, which stays in view, so the values sit beside it;
  recent imports become one block each; and the footer is centred and wraps. End-to-end tests
  check this at 360, 768 and 1280 pixels.

**Platform**
- Username and password login issuing JWT bearer tokens. The first administrator is created on start-up.
- One Spring Boot jar serves the API and the dashboard.

## Data sources

Each of the ten sites has two devices side by side:

| Device | Variables in the app |
|---|---|
| **AQMesh** air-quality pod | CO₂, ozone, NO, NO₂, NOx, CO, PM2.5 and PM10; temperature, humidity, air pressure, wind speed and direction; and the pod's own health: battery voltage, signal strength and status (`OK`, `CHECK_CAL`) |
| **VivaCity** traffic sensor | Vehicles per 15 minutes and average vehicle speed |

The dashboard names the source in its variable list: *Pollutants (AQMesh)*, *Weather (AQMesh)*,
*Traffic (VivaCity)* and *AQMesh pod health*.

The importer reads one CSV layout that combines the two: one row per site and reading time, holding
the AQMesh pod's values and the VivaCity count and speed for the same 15 minutes. `sensor_id` names
the site (`MCR-001` to `MCR-010`), so both devices' figures share it. AQMesh and VivaCity each deliver
their data through their own portal and API in their own layouts, so a download from either has to
be joined into this layout before it is imported.

**Sample data.** `data/` holds the 2 December 2026 export (100 readings, raw and cleaned), which the
tests use, and a month that ends with it: hourly readings from 3 November generated by
`data/generate_month.py` from a fixed seed, then the export itself. The generated hours follow the
export's patterns, with weekday rush hours, quieter weekends, a cold, still spell from 18 to
24 November, and Bonfire Night smoke that lifts PM2.5 into the UK index's warning and high bands. They
are illustrative, not measurements. [data/README.md](../data/README.md) has the details and the ten sites.

## Technology

| Area | Choice |
|---|---|
| Language and runtime | Java 25 (records, sealed interfaces, pattern matching, unnamed variables, virtual threads) |
| Backend | Spring Boot 4.2.0 (Spring Framework 7.1, Spring Security 7.2 resource server), Jackson 3 |
| Persistence | PostgreSQL 18 built into the app (zonky `embedded-postgres`), or your own PostgreSQL 14+; Flyway 12, `JdbcClient` and `NamedParameterJdbcTemplate` |
| CSV | Apache Commons CSV 1.14 |
| Boilerplate | Lombok 1.18 (`@RequiredArgsConstructor`, `@Slf4j`, `@Builder` on records) |
| Build | One Maven 3.9 project in `backend/` with the Maven Wrapper; `frontend-maven-plugin` builds the dashboard into the jar |
| Modularity | Spring Modulith 2.2: application modules verified by `ModularityTests`, module docs, `/actuator/modulith` |
| Frontend | React 19.3, Vite 8, TypeScript 7, React-Bootstrap 2.10 on Bootstrap 5.3 with Bootstrap Icons, Recharts 3, Leaflet 1.9 with React-Leaflet 5 and OpenStreetMap tiles |
| Frontend quality | Vitest 5, Testing Library, Playwright 1.65, oxlint |
| Delivery | `start.bat`, GitHub Actions CI, GitHub Pages; a static Vite version for any web host |

## Health levels

The dashboard grades the pollutants that have health-based limits as **safe** (green), **warning**
(amber) or **high** (red). Colour is never the only cue: every level also carries its icon
(check, triangle, octagon) and its name, the scatter plot uses a different shape per level, and
every chart has a table view with a *Level* column.

Choose the guide in the filter row:

| Pollutant | WHO 2021 guidelines (default) | UK Daily Air Quality Index |
|---|---|---|
| NO₂ (µg/m³) | safe ≤ 25 · warning ≤ 50 · high > 50 (24-hour) | safe ≤ 200 · warning ≤ 400 · high > 400 (1-hour) |
| PM2.5 (µg/m³) | safe ≤ 15 · warning ≤ 25 · high > 25 (24-hour) | safe ≤ 35 · warning ≤ 53 · high > 53 (24-hour) |
| PM10 (µg/m³) | safe ≤ 45 · warning ≤ 50 · high > 50 (24-hour) | safe ≤ 50 · warning ≤ 75 · high > 75 (24-hour) |
| O₃ (µg/m³) | safe ≤ 100 · warning ≤ 120 · high > 120 (8-hour) | safe ≤ 100 · warning ≤ 160 · high > 160 (8-hour) |
| CO (mg/m³) | safe ≤ 4 · warning ≤ 7 · high > 7 (24-hour) | not graded |

- **WHO 2021**: safe is at or below the short-term air quality guideline level; high is above the
  interim target nearest to it ([WHO global air quality guidelines](https://www.who.int/publications/i/item/9789240034228)).
- **UK DAQI**: safe is the Low band (index 1–3), warning is Moderate (4–6), high is High or Very
  high (7–10) ([pollutant concentrations for the DAQI](https://www.gov.uk/government/publications/health-effects-of-air-pollution/pollutant-concentrations-for-the-daily-air-quality-index-daqi)).
- Weather, traffic, pod health, NO, NOx and CO₂ have no health levels; their charts use a single
  blue and say so.

![The same nitrogen dioxide readings under the UK Daily Air Quality Index: every reading is in the Low band, so the card reads Safe](screenshots/dashboard-uk-daqi.png)

Both guides define their figures for averaging periods, while the dashboard grades single readings
and the averages of the chosen interval, so its levels are indicative. Over the sample month the WHO
guide puts NO₂ at *warning* (35.9 µg/m³ on average; 2,409 safe, 3,415 warning and 1,296 high readings),
while every reading is in the DAQI's Low band. For PM2.5 the DAQI finds 34 warning and 64 high
readings, from Bonfire Night and the cold spell.

The limits are domain code: `HealthGuide` and `BandLimits` in the `airquality` module. The overview endpoint
counts readings per level in SQL (`COUNT(*) FILTER (...)`), and the dashboard colours each mark with
the same rule: a value equal to a limit belongs to the lower level.

## Opening the project in IntelliJ IDEA

1. **File → Open…** and choose the project folder. IntelliJ finds the Maven project in `backend/`
   (if it does not, right-click `backend/pom.xml` → **Add as Maven Project**).
2. Set the **Project SDK to JDK 25** (*File → Project Structure → Project*).
3. Lombok support is bundled. Annotation processing is enabled from the Maven compiler settings
   (`<proc>full</proc>`), so no manual setting is needed.
4. Run `start.bat` once, so the dashboard is built into the backend.
5. Use the shared run configurations in `.run/`:

| Run configuration | What it does |
|---|---|
| **Run app** | Runs `ManchesterAirPollutionApplication` (with its built-in database) on <http://localhost:8080> |

`backend/http/manchester_air_pollution.http` holds ready-made API requests for IntelliJ's HTTP Client.
Choose the `local` environment and run **Log in** first.

## Architecture

One Spring Boot application organised as a **Spring Modulith modular monolith**. Each direct
sub-package of `com.example.mtp` is an application module. A module's base package is its public
API; its sub-packages (`application`, `infrastructure`, `web`, `config`…) are internal, and no other
module may use them. `ModularityTests` runs `ApplicationModules.verify()` in every build, so a
reference into another module's internals, a dependency a module has not declared, or a cycle
fails the build.

```mermaid
flowchart TB
    subgraph browser[Browser]
        ui["frontend<br/>React 19 · Vite · React-Bootstrap · Recharts · Leaflet"]
    end
    subgraph jar["manchester_air_pollution.jar (Spring Modulith)"]
        accounts["accounts<br/>users · sign-in · JWT · HTTP security"]
        importing["importing<br/>CSV rules · import use cases · CSV reader · URL fetcher"]
        dashboard["dashboard<br/>read models · dashboard SQL · catalogue"]
        airquality["airquality<br/>readings · metrics · health guides"]
        shared["shared<br/>400 handling · JDBC values"]
    end
    db[(PostgreSQL)]
    ui -- "JSON over HTTPS<br/>Bearer token" --> jar
    importing --> airquality
    dashboard --> airquality
    importing --> shared
    dashboard --> shared
    importing --> db
    dashboard --> db
    accounts --> db
```

| Module | API (base package) | Internal packages | May depend on |
|---|---|---|---|
| `airquality` | Immutable model: `Reading`, `Sensor`, `Metric`, `Pollutant`, `HealthGuide`, `BandLimits`… | — | nothing |
| `importing` | `ImportReadingsUseCase`, `ImportHistoryUseCase`, `ImportCommand`, `ImportSource`, `ImportResult`, `ImportReport`, `ImportSummary` | `domain` (CSV row rules: `ReadingRowMapper`, `BatchScreen`), `application` (services, ports), `infrastructure.csv/.http/.persistence`, `web`, `seed`, `config` | `airquality`, `shared`, `shared :: jdbc` |
| `dashboard` | `DashboardUseCase` and its read models (`ReadingFilter`, `Overview`, `SensorSeries`…), `InvalidQueryException` | `application`, `infrastructure` (dashboard SQL), `web` (dashboard and catalogue controllers), `config` | `airquality`, `shared`, `shared :: jdbc` |
| `accounts` | `AdminAccountUseCase`, `UserAccount`, `Role`, `AdminAccountRequest` | `application`, `infrastructure` (JDBC), `security` (JWT, `SecurityConfig`), `web` (sign-in), `config` | nothing |
| `shared` | `InvalidRequestException`; named interface `jdbc` (`SqlValues`) | `web` (`ApiExceptionHandler`), `config` (`Clock`) | nothing |
| `frontend/` | React single-page app, packaged as `classpath:/static` | — | — |

Inside each module the hexagonal style is kept: services in `application` are plain Java and depend
on ports; the module's `config` class is the only place they meet Spring. The allowed dependencies
are declared in each module's `package-info.java` (`@ApplicationModule(allowedDependencies = …)`).
`./mvnw test` in `backend/` also writes PlantUML diagrams and module canvases to `backend/target/spring-modulith-docs`.

The Flyway migrations stay in one location (`backend/src/main/resources/db/migration`) so existing
databases keep their migration history.

### Design principles in the code

- **Data-oriented programming.** Data is modelled as immutable records validated in their compact
  constructors. Alternatives are sealed interfaces handled with exhaustive pattern matching:
  `RowResult` (accepted | rejected), `ImportSource` (uploaded file | remote URL), `ImportResult`
  (completed | failed), `AdminProvisioning`, and for the readings table `LevelChoice` (any level | one
  level of one variable) and `ValueFilter` (none | a value range). Behaviour lives in small pure
  functions such as `ReadingRowMapper.map`, `BatchScreen.screen` and `BandLimits.rangeOf`.
- **The frontend works the same way.** Data is `readonly` types and discriminated unions (`QueryState`,
  `ImportState`, the air-quality `Verdict`). Pure functions in model modules (`filters/settings.ts`,
  `dashboard/summary.ts`, `readings/columns.ts`, `lib/`) turn data into what is shown. Components only
  render. One hook, `useQuery`, loads data everywhere.
- **Immutability.** Records copy their collections (`List.copyOf`, `Set.copyOf`); there are no setters.
  The readings page is assembled from immutable rows with collectors, not a mutable builder.
- **SOLID.**
  - **Single responsibility:** each class does one thing (mapping, screening, storing, querying).
  - **Open/closed:** a new variable needs an enum constant, a migration and one line in the
    `reading_metric_values` view. The dashboard queries and charts stay unchanged.
  - **Liskov substitution:** tests swap in in-memory fakes for every port, and the frontend's demo API
    stands in for the HTTP API.
  - **Interface segregation:** read and write ports are separate (`ImportBatchRepository`,
    `ImportHistoryQueries`).
  - **Dependency inversion:** services depend on ports; each module's `config` class is the only
    place they meet Spring.
- **Layers in the frontend.** `lib/` is pure logic with no React. `api/` holds the `DashboardApi` port
  with its HTTP and in-browser adapters. `hooks/` loads data. `components/` holds the shared,
  Bootstrap-based building blocks (panel, page header, band key, feedback). The feature folders
  (`filters/`, `dashboard/`, `readings/`, `imports/`, `auth/`, `layout/`) compose them.
- **Lombok** removes ceremony without hiding design: `@RequiredArgsConstructor` for constructor
  injection, `@Slf4j` for logging, and `@Builder` on the two records with many components.
- **`var`** for local variables throughout.

## Data model

Flyway migrations in `backend/src/main/resources/db/migration` create this schema:

```mermaid
erDiagram
    sensors ||--o{ readings : "takes"
    import_batches |o--o{ readings : "loaded"
    readings ||--|{ pollutant_measurements : "has"
    pollutants ||--o{ pollutant_measurements : "defines"
    readings ||--|| weather_observations : "has"
    readings ||--|| traffic_counts : "has"
    readings ||--|| device_health : "has"

    sensors { varchar sensor_id PK
              varchar location_name
              varchar site_type }
    readings { uuid reading_id PK
               varchar sensor_id FK
               uuid import_id FK
               timestamptz time_stamp
               numeric latitude
               numeric longitude
               varchar status }
    pollutants { varchar pollutant_code PK
                 varchar pollutant_name
                 varchar unit }
    pollutant_measurements { uuid reading_id PK,FK
                             varchar pollutant_code PK,FK
                             numeric value
                             varchar data_quality }
    weather_observations { uuid reading_id PK,FK
                           numeric temperature_c
                           numeric humidity_pct
                           numeric pressure_hpa
                           numeric wind_speed_ms
                           varchar wind_dir }
    traffic_counts { uuid reading_id PK,FK
                     int vehicle_count_15min
                     numeric avg_vehicle_speed_kmh }
    device_health { uuid reading_id PK,FK
                    numeric battery_v
                    smallint signal_dbm }
    import_batches { uuid import_id PK
                     varchar source_type
                     text source_name
                     varchar status
                     int rows_inserted
                     int rows_duplicate
                     int rows_rejected }
```

`app_users` holds the dashboard accounts. Two views serve reporting:

- **`reading_metric_values`** unpivots every variable into `(reading_id, metric_code, value, data_quality)`,
  so one parameterised query charts any of the 16 variables.
- **`readings_flat`** rebuilds the original one-row-per-reading export, including `qc_flag`. It is handy
  for ad-hoc SQL: `SELECT * FROM readings_flat ORDER BY time_stamp;`.

| CSV column | Stored in |
|---|---|
| `guid` | `readings.reading_id` |
| `sensor_id`, `location_name`, `site_type` | `sensors` (once per sensor) and `readings.sensor_id` |
| `time_stamp`, `lat`, `long`, `status` | `readings.time_stamp`, `latitude`, `longitude`, `status` |
| `CO2_ppm`, `O3_ugm3`, `NO_ugm3`, `NO2_ugm3`, `NOx_ugm3`, `CO_mgm3`, `PM2_5_ugm3`, `PM10_ugm3` | `pollutant_measurements` (one row per pollutant; units in `pollutants`) |
| `temperature_c`, `humidity_pct`, `pressure_hpa`, `wind_speed_ms`, `wind_dir` | `weather_observations` |
| `vehicle_count_15min`, `avg_vehicle_speed_kmh` | `traffic_counts` |
| `battery_v`, `signal_dbm` | `device_health` |
| `qc_flag` (optional) | `pollutant_measurements.data_quality`, plus `readings.status` |

## How a CSV is imported

1. **Read**: RFC 4180 via Commons CSV. Quoted commas, CRLF and a UTF-8 byte-order mark are fine.
   Header names are matched without regard to case.
2. **Check the header.** A file missing any of the 25 required columns fails as a whole (HTTP 422)
   and is recorded in the history.
3. **Validate each line** and collect every problem, not just the first. The checks are:
   - required values are present;
   - the `guid` is a UUID;
   - the timestamp is ISO-8601 with a time zone;
   - numbers parse and sit in plausible ranges (humidity 0–100, latitude ±90, pollutants ≥ 0…);
   - counts are whole numbers;
   - wind direction, site type and status are known codes.
4. **Clean**: an ozone value of exactly `2` (the AQMesh readings' floor placeholder, written without the
   usual decimal place) is stored as `0.0` with `data_quality = ZERO_FILLED`. `qc_flag` tokens
   such as `O3_ZERO_FILLED` mark already-cleaned values the same way.
5. **Screen within the file.** Later lines that repeat a `guid`, repeat a sensor's timestamp, or describe
   a sensor differently from its first line are rejected.
6. **Store** in one transaction: upsert the sensors, insert the readings with
   `ON CONFLICT DO NOTHING`, then insert the measurements of the readings that were new.
7. **Report**: lines read, stored, skipped as duplicates and rejected, plus up to 200 rejected lines
   with their reasons (HTTP 201). The status is `SUCCEEDED`, `COMPLETED_WITH_ERRORS` or `FAILED`.

## Database scripts

The application builds its own schema with Flyway; [`database/`](../database/README.md) holds the SQL you
run by hand, each script tested by `database/tests/run-sql-tests.sh`:

| Folder | What it is for |
|---|---|
| `setup/` | `create-local-databases.sql`: the `mtp` role and the `mtp` and `mtp_test` databases on your own PostgreSQL |
| `seed/` | `sample-readings.sql`: the 2 December 2026 export as plain SQL, safe to run twice |
| `queries/` | health levels per location, a location summary, and data-quality checks |
| `maintenance/` | `clear-readings.sql`: removes readings, sensors and imports, keeps users |
| `analysis/` | the cleaning scripts behind the cleaned export: flat table, normalised schema, locations 1 to 3 |


Everything under `/api` except login needs `Authorization: Bearer <token>`. Errors are
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem details.

| Method and path | Purpose |
|---|---|
| `POST /api/auth/login` | `{username, password}` → `{accessToken, tokenType, expiresAt, user}`; 401 if wrong |
| `GET /api/auth/me` | The signed-in user |
| `GET /api/metrics` | The 16 variables: code, label, unit, category |
| `GET /api/health-guides` | The WHO 2021 and UK DAQI guides, with safe and warning limits per graded variable |
| `GET /api/sensors` | Sensors with average position, reading count, first and last reading |
| `GET /api/dashboard/overview?metric=NO2&guide=WHO_2021` | Counts, time span, average/min/max, peak, flagged and zero-filled counts, readings per health level |
| `GET /api/dashboard/time-series?metric=NO2&bucket=HOUR` | One series per sensor; `bucket` = `RAW`, `HOUR`, `DAY`, `WEEK`, `MONTH` |
| `GET /api/dashboard/locations?metric=NO2` | Average, min, max, latest reading (value and time) and position per sensor, highest average first |
| `GET /api/dashboard/hourly-profile?metric=NO2` | Average per site type and hour of day (UK time) |
| `GET /api/dashboard/correlation?x=VEHICLE_COUNT&y=NO2` | Paired values, Pearson *r*, sample count |
| `GET /api/readings?page=0&size=25` | Flat readings, newest first. Add `metric=NO2&level=HIGH` (and optionally `guide=UK_DAQI`) for only the readings at one health level |
| `POST /api/imports/file` | Multipart field `file` → 201 report, or 422 problem |
| `POST /api/imports/url` | `{url}` → 201 report, or 422 problem |
| `GET /api/imports?limit=20` | Import history |
| `GET /actuator/health` | Liveness and readiness (public) |

Dashboard endpoints share the filter parameters `from` and `to` (ISO instants, inclusive),
`sensorIds` (repeatable; omit for all), `includeFlagged` and `includeZeroFilled` (both default `true`).
Variable codes are accepted in any case, so `NO2`, `nox` and `pm2.5` all work.

## Configuration

Set these as environment variables. Defaults live in `backend/src/main/resources/application.yml`.

| Variable | Default | Meaning |
|---|---|---|
| `MTP_DB_EMBEDDED` | `true` | Run PostgreSQL inside the app. Set `false` to use your own server (the next row) |
| `MTP_DATA_DIR`, `MTP_DB_PORT` | `%USERPROFILE%\.manchester_air_pollution\db`, `54321` | Where the built-in database keeps its data, and its port (user `postgres`, database `postgres`, no password, local connections only) |
| `MTP_DB_URL`, `MTP_DB_USERNAME`, `MTP_DB_PASSWORD` | `jdbc:postgresql://localhost:5432/mtp`, `mtp`, `mtp` | Your own database, with `MTP_DB_EMBEDDED=false` |
| `MTP_JWT_SECRET` | *(random per start)* | HMAC-SHA256 signing secret, at least 32 bytes. Set it, or every restart signs users out |
| `MTP_ADMIN_USERNAME`, `MTP_ADMIN_PASSWORD` | `demo`, `demo` | The sample account created on first start and shown on the sign-in page. Set a long password before putting the app on the internet |
| `MTP_SAMPLE_DATA` | `true` | Load the sample month into an empty database |
| `MTP_IMPORT_ALLOW_PRIVATE_HOSTS` | `false` | Allow URL imports from localhost and private networks |
| `MTP_CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Origins allowed to call the API directly |
| `PORT` | `8080` | HTTP port |

You don't need to set any of these to run the app on your own PC.

Further settings, such as upload limits, URL timeouts, maximum download size, the number of errors
reported and the reporting time zone (`Europe/London`), are under `mtp.*` in `application.yml`.

**Map tiles.** The sensor map loads street tiles from OpenStreetMap's standard tile server, whose
[usage policy](https://operations.osmfoundation.org/policies/tiles/) allows light use with the
attribution the map shows. For heavy use, change `TILE_URL` and `ATTRIBUTION` in
`frontend/src/dashboard/charts/sensorMapModel.ts` and the `img-src` of the Content-Security-Policy
in `SecurityConfig` to your own tile server or a commercial provider. Without internet access the
map still shows the sensors and landmarks on a plain grid.

## Testing

Every layer has its own tests, from the domain rules to a real browser.

| Level | Where | What it checks | Needs |
|---|---|---|---|
| Module structure | `ModularityTests` | Spring Modulith: no cycles, no access to another module's internals, only declared dependencies; writes module docs | nothing |
| Domain unit | `backend/src/test/…/airquality`, `…/importing/domain` | CSV row rules and columns, batch screening, code lookup, health-guide limits and the band rule, model invariants | nothing |
| Application unit | `backend/src/test/…/*/application` | the import pipeline, the dashboard overview and band counts, accounts and import history, with hand-written in-memory fakes | nothing |
| Infrastructure unit | `backend/src/test/…/importing/infrastructure` | the CSV reader, the URL guard, and every line of the sample month through the real reader, mapper and screen | nothing |
| Infrastructure integration | `PostgresAdaptersIT` | Flyway migrations, the JDBC adapters and the dashboard SQL: duplicates skipped, NO₂ average 42.049 µg/m³, 12/58/30 readings safe/warning/high | PostgreSQL |
| Web layer | `backend/src/test/…/dashboard/web`, `…/importing/web` | request binding (codes in any case, dates, locations), JSON responses, 400s for unknown codes, upload checks; MockMvc without a Spring Boot context or database | nothing |
| Whole application | `ManchesterAirPollutionApplicationIT` | logs in, imports the raw export, re-imports the cleaned one as duplicates, and checks the dashboard figures under both guides | PostgreSQL |
| SQL scripts | `database/tests/run-sql-tests.sh` | the migrations as plain SQL, the seed, queries, maintenance and analysis scripts, and the setup script | PostgreSQL, `psql` |
| Frontend unit | `frontend/src/**/*.test.ts` | CSV parser, UK time, scales, statistics, band rules, map label placement, the sites' ranking and their average, the sample month moved to end today, the search-and-filter model (dates, presets, location search, the automatic time interval), the `useQuery` hook, the time-span tile, page addresses, remembered filters, the readings CSV export, and the demo store, checked against the SQL's figures and against the sample month's figures worked out separately | Node |
| Frontend component | `frontend/src/**/*.test.tsx` | the search and filter panel (including Escape in the location search), the filter bar that follows the page, the air-quality card and tiles, band legend, readings table, hour-of-day grid, navbar, footer and login form | Node |
| End-to-end | `frontend/e2e` | Playwright against the static version on the sample month: sign in, WHO and UK DAQI levels, PM2.5, location search, prefilled and quick dates, the automatic time interval and daily averages, every site together and one site on its own, the filter bar, the sensor map and its popups, readings by level, re-importing the export, layouts at 360, 768 and 1280 pixels (no sideways scrolling, icons in line with their text), and the static build served from a sub-folder of a web host and opened straight from disk | Node, Chromium |

```powershell
cd backend
.\mvnw.cmd verify                   # module structure, unit and web-layer tests (no database)
.\mvnw.cmd verify -DskipITs=false   # plus both integration tests: need a PostgreSQL with an empty mtp_test database (CI has one)
cd ..\frontend                       # the rest needs Node 22.12+ (winget install OpenJS.NodeJS.LTS)
npm run lint && npm run typecheck && npm test   # unit and component tests (Vitest)
npm run e2e:install                             # once: downloads Playwright's Chromium
npm run e2e                                     # builds the demo and runs the browser tests
```

- **No mocking framework:** the Java tests swap in hand-written fakes for the ports.
- **Integration tests empty their database first**, so point `MTP_TEST_DB_URL` (with
  `MTP_TEST_DB_USERNAME` and `MTP_TEST_DB_PASSWORD`) at a throwaway database. The SQL tests make and
  drop their own scratch database (`mtp_sqltest`); the role needs `CREATEDB`.
- **End-to-end tests** run in Playwright's Chromium; set `MTP_E2E_CHANNEL=chrome` to use an installed
  Chrome instead. A failed run leaves a trace and screenshots in `frontend/test-results/`.
- **GitHub Actions** (`.github/workflows/ci.yml`; the README shows how to set it up) runs all of the above on every push and pull request:
  Maven with both integration tests and then the SQL tests against a PostgreSQL service container, and
  the frontend checks with Playwright's Chromium. It uploads the jar and the static version as
  artifacts. The SQL script tests (`database/tests/run-sql-tests.sh`) are Bash, so they run in CI. A second workflow, `.github/workflows/pages.yml`, publishes the static
  version to GitHub Pages.

## Static JavaScript version (cPanel and GitHub Pages)

The dashboard also runs as a static site, with no Java, database or server: in demo mode it answers
every request in the browser from the bundled sample month. It is a Vite build of `index.html`,
`favicon.svg` and an `assets/` folder holding one plain script (the app, its styles and the sample
month), the fonts and the images, linked with relative paths. So it works from any folder of any
web host, and it also opens straight from disk: double-click `index.html`.

```bash
cd frontend
npm ci
npm run build:demo        # writes the site to dist-demo/
npm run preview:demo      # serves it on http://localhost:4174
npm run package:website   # the site as a standalone Vite project, in dist-website/
```

`npm run package:website` (`frontend/scripts/package-website.mjs`) writes
`dist-website/manchester-air-pollution-website/`: the same source in the usual Vite layout, with
`npm run dev`, `npm run build` (into `dist/`), `npm run preview`, `npm test` and `npm run lint`, its
unit tests, a GitHub Pages workflow, a README (from `frontend/website/`), two screenshots, and a
ready-built `dist/`. It is the version to put in a repository or a portfolio of its own. The browser
tests stay in this repository, as they use its scripts.

Publishing:

- **cPanel:** in File Manager, open `public_html`, create a folder (for example
  `manchester-air-pollution`) and upload the contents of `dist-demo/` (or of the website project's
  `dist/`): `index.html`, `favicon.svg` and the `assets` folder. Zipping them, uploading the zip and
  choosing Extract is quickest. The dashboard is then at
  `https://your-domain/manchester-air-pollution/`.
- **GitHub Pages, from this repository:** in Settings > Pages > Build and deployment, set Source to
  **GitHub Actions**. The `pages.yml` workflow then builds and publishes the site on every push to
  `main` that changes the frontend, or when you run it from the Actions tab. The site is at
  `https://<user>.github.io/<repository>/`.

How it behaves:

- Sign in with **demo** / **demo**, which the page fills in for you.
- Every page works: the dashboard, search and filter, the sensor map, the readings table and imports.
  Uploaded CSV files are read in the browser and kept until the page is reloaded. Nothing is sent
  anywhere.
- Import from URL works only for sites that allow cross-origin downloads.
- The sensor map loads its street tiles from OpenStreetMap. Without internet it shows the sensors
  and landmarks on a plain grid.
- It runs from a web host and straight from disk alike. That is why it is one plain (classic) script
  rather than the usual JavaScript modules: browsers refuse module scripts, and anything marked
  `crossorigin`, on a page opened from disk.

`src/api/index.ts` picks the in-browser adapter in demo mode. Production builds never contain the
demo code or data.

## Security notes

- **Passwords** are stored with bcrypt, through Spring Security's delegating encoder.
- **Tokens** are stateless, HS256-signed JWTs (8 h by default) that carry a `roles` claim; the server
  keeps no sessions. CSRF protection is off because tokens travel in the `Authorization` header, never
  in cookies. In the browser, tokens are kept in `sessionStorage`.
- **Response headers:** a strict Content-Security-Policy (scripts from the same origin only; images
  also from `tile.openstreetmap.org` for the map's street tiles),
  `X-Frame-Options: DENY`, and Spring Security's default headers.
- **URL imports** accept only `http(s)` URLs without credentials. By default they refuse loopback,
  private, link-local, CGNAT and IPv6 unique-local addresses, on the first request and on every
  redirect (at most 3). Downloads are limited in size and time. DNS can still change between the
  check and the connection; on a high-risk deployment, also restrict outbound traffic at the network level.
- **Uploads** are limited to 20 MB, and only `.csv` files are accepted.
- **Login rate limiting:** not built in. Add it at the reverse proxy if the dashboard is reachable from the internet.

## Project layout

```text
manchester_air_pollution/
├── backend/                     the Spring Boot backend: one Spring Modulith project
│   ├── pom.xml                  Spring Boot 4.2.0, Spring Modulith 2.2, Java 25; builds the dashboard into the jar
│   ├── mvnw, mvnw.cmd, .mvn/    Maven Wrapper: downloads Maven 3.9.11 on first use
│   ├── src/main/java/com/example/mtp/
│   │   ├── airquality/          module: the shared air-quality model
│   │   ├── importing/           module: CSV import (domain rules, services, adapters, web, seed)
│   │   ├── dashboard/           module: dashboard read side (services, SQL, web)
│   │   ├── accounts/            module: accounts, sign-in, JWT and HTTP security
│   │   └── shared/              module: 400 handling, JDBC value conversions, clock
│   ├── http/                    IntelliJ HTTP Client requests
│   ├── src/main/resources/      application.yml, Flyway migrations, the sample month
│   └── src/test/                unit, web-layer, modularity and integration tests
├── frontend/                    React 19 + Vite + Bootstrap 5 dashboard (Maven-built into the jar)
├── database/                    SQL to run by hand: setup, seed, queries, maintenance, analysis,
│                                and tests/run-sql-tests.sh
├── start.bat                    builds (first time) and runs the app, then opens the browser
├── README.md                    how to run it
├── data/                        the 2 December 2026 export (raw and cleaned), the sample month and its
│                                generator, generate_month.py
├── docs/                        this guide and the screenshots
├── .run/                        shared IntelliJ run configurations
└── .github/                     CI and GitHub Pages workflows
```

The base package is `com.example.mtp` and the Maven group is `com.example`. Rename both to your
organisation's before publishing.

Each module's `package-info.java` describes it; `frontend/README.md` covers the dashboard.
