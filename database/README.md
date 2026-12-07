# Database scripts

SQL for setting up, filling, querying and maintaining the PostgreSQL database behind
Manchester Air Pollution Tracker. Every script here is checked against a real PostgreSQL
server by [`tests/run-sql-tests.sh`](tests/run-sql-tests.sh), locally and in CI.

The application's tables are created and upgraded by **Flyway** from
[`backend/src/main/resources/db/migration`](../backend/src/main/resources/db/migration):
start the backend once and the schema is there. Those migrations stay the single source of truth for
the schema; nothing in this folder redefines it.

| Folder | Script | What it does |
|---|---|---|
| `setup/` | `create-local-databases.sql` | Creates the `mtp` login role and the `mtp` and `mtp_test` databases on a PostgreSQL server you already run. You don't need it with the app's built-in database |
| `seed/` | `sample-readings.sql` | Loads the 2 December 2026 export (100 readings, ten sensors) into the application's tables, exactly as the importer stores the cleaned CSV. Safe to run twice |
| `queries/` | `health-levels.sql` | Readings per safe, warning and high level for each graded pollutant, under the WHO 2021 guidelines and the UK Daily Air Quality Index |
| | `location-summary.sql` | One row per location: NO₂ and PM2.5 averages with their WHO level, the NO₂ peak, and traffic |
| | `data-quality.sql` | CHECK_CAL readings per sensor, zero-filled values per pollutant, and the latest imports |
| `maintenance/` | `clear-readings.sql` | Deletes every reading, sensor and import; keeps the user accounts and the pollutant list |
| `analysis/` | `01-flat-readings-2026-12-02.sql` | The cleaned export as one flat table, one row per CSV line |
| | `02-normalise.sql` | Normalises that flat table into sensors, readings, pollutant values, weather, traffic and device health, with a `readings_flat` view that rebuilds the original layout |
| | `03-normalise-locations-1-3.sql` | The same normalised tables for locations 1 to 3 only (Oxford Road, Piccadilly Gardens, Mancunian Way) in schema `sensors_001_003` |
| `tests/` | `run-sql-tests.sh` | Runs all of the above in a scratch database and checks the results |

The `analysis/` scripts are the standalone versions of the earlier data work. They build their tables
in the `analysis` schema (and `sensors_001_003`), so they can run in the application's database without
touching its tables. Run them in order: 01, then 02 or 03.

## Running a script

The app's built-in database is reachable while the app is running: host `localhost`, port `54321`,
user `postgres`, database `postgres`, no password. In IntelliJ IDEA, add it under
**Database → + → Data Source → PostgreSQL**, then open a script and run it against that data source.

With `psql`:

```powershell
psql -h localhost -p 54321 -U postgres -d postgres -f database/queries/health-levels.sql
```

To fill an empty database without the sample month: start the app once with `MTP_SAMPLE_DATA=false`
(that creates the tables), then run `seed/sample-readings.sql`.

## Backup and restore

The built-in database keeps its files in `%USERPROFILE%\.manchester_air_pollution\db`. To back it up,
stop the app and copy that folder. To start again with an empty database, stop the app and delete it.

`maintenance/clear-readings.sql` cannot be undone, so take a backup first.

## Tests

```bash
PGHOST=localhost PGUSER=mtp PGPASSWORD=mtp ./database/tests/run-sql-tests.sh
```

The script creates a scratch database (`mtp_sqltest`, or `MTP_SQLTEST_DB`), so the role needs
`CREATEDB`. It applies the Flyway migrations as plain SQL, loads the seed twice, runs each query and
compares the results with the dashboard's figures (for example 12 safe, 58 warning and 30 high NO₂
readings under WHO 2021), runs the maintenance and analysis scripts, and drops the scratch database.
Add `--with-setup` to also run `setup/create-local-databases.sql` twice; that needs a superuser and
creates the `mtp` role and databases if they are missing.
