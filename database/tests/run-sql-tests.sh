#!/usr/bin/env bash
# Runs every SQL file in database/ against a real PostgreSQL server and checks the results:
# the Flyway migrations as plain SQL, the seed data, the example queries, the maintenance script
# and the analysis scripts. Works in a scratch database that it creates and drops.
#
#   PGHOST=localhost PGUSER=mtp PGPASSWORD=mtp ./database/tests/run-sql-tests.sh
#   ./database/tests/run-sql-tests.sh --with-setup     # also runs setup/create-local-databases.sql
#                                                      # (needs a superuser; creates mtp and mtp_test)
#
# Connection settings are the usual libpq variables (PGHOST, PGPORT, PGUSER, PGPASSWORD).
# The role needs CREATEDB. MTP_SQLTEST_DB names the scratch database (default mtp_sqltest).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DB_DIR="$ROOT/database"
MIGRATIONS="$ROOT/backend/src/main/resources/db/migration"
DB="${MTP_SQLTEST_DB:-mtp_sqltest}"
ADMIN_DB="${MTP_SQLTEST_ADMIN_DB:-postgres}"
WITH_SETUP=false
# Quiet the NOTICEs from DROP ... IF EXISTS; warnings and errors still show.
export PGOPTIONS="${PGOPTIONS:-} -c client_min_messages=warning"
[[ "${1:-}" == "--with-setup" ]] && WITH_SETUP=true

PASSED=0
FAILED=0

psql_admin() { psql -X -q -v ON_ERROR_STOP=1 -d "$ADMIN_DB" "$@"; }
psql_db() { psql -X -q -v ON_ERROR_STOP=1 -d "$DB" "$@"; }
value() { psql -X -tA -v ON_ERROR_STOP=1 -d "$DB" -c "$1"; }
rows_of() { psql -X -tA -F'|' -v ON_ERROR_STOP=1 -d "$DB" -f "$1"; }

check() { # description, actual, expected
  if [[ "$2" == "$3" ]]; then
    PASSED=$((PASSED + 1))
    printf '  ok    %s\n' "$1"
  else
    FAILED=$((FAILED + 1))
    printf '  FAIL  %s\n        expected: %s\n        actual:   %s\n' "$1" "$3" "$2"
  fi
}

cleanup() { psql_admin -c "DROP DATABASE IF EXISTS \"$DB\"" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "SQL tests in scratch database $DB"
psql_admin -c "DROP DATABASE IF EXISTS \"$DB\"" -c "CREATE DATABASE \"$DB\"" >/dev/null

echo "Flyway migrations, applied as plain SQL in version order"
while IFS= read -r migration; do
  psql_db -f "$migration" >/dev/null
done < <(find "$MIGRATIONS" -name 'V*__*.sql' | sort -V)
check "nine tables" "$(value "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'")" 9
check "two reporting views" "$(value "SELECT count(*) FROM information_schema.views WHERE table_schema = 'public'")" 2
check "eight pollutants seeded" "$(value "SELECT count(*) FROM pollutants")" 8

echo "seed/sample-readings.sql"
psql_db -f "$DB_DIR/seed/sample-readings.sql" >/dev/null
check "100 readings" "$(value "SELECT count(*) FROM readings")" 100
check "ten sensors" "$(value "SELECT count(*) FROM sensors")" 10
check "800 pollutant values" "$(value "SELECT count(*) FROM pollutant_measurements")" 800
check "weather, traffic and device rows for every reading" \
  "$(value "SELECT (SELECT count(*) FROM weather_observations) || '/' || (SELECT count(*) FROM traffic_counts) || '/' || (SELECT count(*) FROM device_health)")" "100/100/100"
check "five zero-filled ozone values" "$(value "SELECT count(*) FROM pollutant_measurements WHERE data_quality = 'ZERO_FILLED'")" 5
check "seven CHECK_CAL readings" "$(value "SELECT count(*) FROM readings WHERE status <> 'OK'")" 7
check "NO2 average as the dashboard shows it" "$(value "SELECT round(avg(value), 3) FROM pollutant_measurements WHERE pollutant_code = 'NO2'")" "42.049"
check "16 metric values per reading in reading_metric_values" "$(value "SELECT count(*) FROM reading_metric_values")" 1600
check "readings_flat rebuilds the qc_flag column" "$(value "SELECT count(*) FROM readings_flat WHERE qc_flag <> 'PASS'")" 11
psql_db -f "$DB_DIR/seed/sample-readings.sql" >/dev/null
check "running the seed twice adds nothing" "$(value "SELECT count(*) || '/' || (SELECT count(*) FROM import_batches) FROM readings")" "100/1"

echo "queries/health-levels.sql"
health="$(rows_of "$DB_DIR/queries/health-levels.sql" | LC_ALL=C sort)"
expected_health="$(LC_ALL=C sort <<'EOF'
WHO_2021|O3|100|0|0|28.2|8-hour mean
WHO_2021|NO2|12|58|30|42.0|24-hour mean
WHO_2021|CO|100|0|0|0.8|24-hour mean
WHO_2021|PM2_5|56|40|4|15.4|24-hour mean
WHO_2021|PM10|100|0|0|26.2|24-hour mean
UK_DAQI|O3|100|0|0|28.2|8-hour running mean
UK_DAQI|NO2|100|0|0|42.0|1-hour mean
UK_DAQI|PM2_5|100|0|0|15.4|24-hour mean
UK_DAQI|PM10|100|0|0|26.2|24-hour mean
EOF
)"
check "readings per level match the dashboard (WHO NO2 12/58/30, every DAQI reading safe)" "$health" "$expected_health"

echo "queries/location-summary.sql"
summary="$(rows_of "$DB_DIR/queries/location-summary.sql")"
check "one row per location" "$(wc -l <<<"$summary" | tr -d ' ')" 10
check "Princess Road first, with a high NO2 average" "$(head -n1 <<<"$summary" | cut -d'|' -f1,5,6)" "MCR-007|50.3|HIGH"
check "the other nine at warning level" "$(cut -d'|' -f6 <<<"$summary" | grep -c WARNING)" 9

echo "queries/data-quality.sql"
quality="$(rows_of "$DB_DIR/queries/data-quality.sql")"
check "CHECK_CAL readings per sensor add up to 7" "$(awk -F'|' 'NF == 4 { total += $4 } END { print total }' <<<"$quality")" 7
check "zero-filled values per pollutant" "$(awk -F'|' 'NF == 2' <<<"$quality")" "O3|5"
check "import history lists the seed batch" "$(awk -F'|' 'NF == 9 { print $3 "|" $5 "|" $7 }' <<<"$quality")" \
  "aqmesh_vivacity_manchester_2026-12-02_cleaned.csv|SUCCEEDED|100"

echo "analysis/01 to 03 (their own schemas)"
for script in "$DB_DIR"/analysis/0*.sql; do
  psql_db -f "$script" >/dev/null
done
psql_db -f "$DB_DIR/analysis/02-normalise.sql" >/dev/null
check "flat table holds the 100 cleaned rows" "$(value "SELECT count(*) FROM analysis.air_pollution_readings")" 100
check "normalised: 10 sensors, 100 readings, 800 pollutant values" \
  "$(value "SELECT (SELECT count(*) FROM analysis.sensors) || '/' || (SELECT count(*) FROM analysis.readings) || '/' || (SELECT count(*) FROM analysis.pollutant_measurements)")" "10/100/800"
check "normalised: five zero-filled ozone values" "$(value "SELECT count(*) FROM analysis.pollutant_measurements WHERE data_quality = 'ZERO_FILLED'")" 5
check "analysis.readings_flat rebuilds 100 rows" "$(value "SELECT count(*) FROM analysis.readings_flat")" 100
check "same NO2 average as the application's tables" "$(value "SELECT round(avg(value), 3) FROM analysis.pollutant_measurements WHERE pollutant_code = 'NO2'")" "42.049"
check "locations 1 to 3: 3 sensors, 30 readings, 240 values" \
  "$(value "SELECT (SELECT count(*) FROM sensors_001_003.sensors) || '/' || (SELECT count(*) FROM sensors_001_003.readings) || '/' || (SELECT count(*) FROM sensors_001_003.pollutant_measurements)")" "3/30/240"
check "the application's tables are untouched" "$(value "SELECT count(*) FROM public.readings")" 100

echo "maintenance/clear-readings.sql"
psql_db -c "INSERT INTO app_users (username, password_hash, display_name, role) VALUES ('sqltest', 'x', 'SQL test', 'ANALYST')" >/dev/null
psql_db -f "$DB_DIR/maintenance/clear-readings.sql" >/dev/null
check "readings, sensors and imports deleted" \
  "$(value "SELECT (SELECT count(*) FROM readings) + (SELECT count(*) FROM sensors) + (SELECT count(*) FROM import_batches)")" 0
check "users and pollutants kept" "$(value "SELECT (SELECT count(*) FROM app_users) || '/' || (SELECT count(*) FROM pollutants)")" "1/8"

if $WITH_SETUP; then
  echo "setup/create-local-databases.sql (run twice)"
  psql_admin -f "$DB_DIR/setup/create-local-databases.sql" >/dev/null
  psql_admin -f "$DB_DIR/setup/create-local-databases.sql" >/dev/null
  check "role mtp and databases mtp, mtp_test exist" \
    "$(psql -X -tA -d "$ADMIN_DB" -c "SELECT (SELECT count(*) FROM pg_roles WHERE rolname = 'mtp') || '/' || (SELECT count(*) FROM pg_database WHERE datname IN ('mtp', 'mtp_test'))")" "1/2"
fi

echo
if ((FAILED > 0)); then
  echo "$FAILED of $((PASSED + FAILED)) checks failed"
  exit 1
fi
echo "All $PASSED checks passed"
