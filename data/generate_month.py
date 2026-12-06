#!/usr/bin/env python3
"""Generates a month of sample readings for the ten Manchester sites.

Writes aqmesh_vivacity_manchester_2026-11-03_to_2026-12-02_cleaned.csv beside this script: hourly
readings from 3 November 2026 00:00 UTC to 2 December 05:59, generated from a fixed seed, followed by
the 2 December export as it is (100 readings, 06:06 to 21:10). The generated hours are synthetic but
follow the patterns of the export, so every chart, date range and time interval has data to show:

- VivaCity traffic peaks at 07:00-09:00 and 16:00-18:00 on weekdays, with quieter weekends;
- AQMesh nitrogen dioxide rises with traffic and still air, and ozone falls where NO2 is high
  (now and then to the placeholder that the importer stores as a zero-filled 0.0);
- a cold, still, foggy spell from 18 to 24 November traps pollution, and the smoke of Bonfire Night
  (5 November) and the weekend displays after it lifts PM2.5 into the UK index's warning and high bands;
- pods drift in battery voltage and signal strength, and four of them ask for a calibration check.

The file uses the cleaned layout (26 columns, with qc_flag). Run it from anywhere:
    python3 data/generate_month.py
"""

import csv
import math
import random
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
EXPORT = HERE / 'aqmesh_vivacity_manchester_2026-12-02_cleaned.csv'
# The app loads the month from the backend's resources; the browser-only demo bundles its own copy.
OUTPUTS = [
    HERE.parent / 'backend/src/main/resources/sample-data/aqmesh_vivacity_manchester_2026-11-03_to_2026-12-02_cleaned.csv',
    HERE.parent / 'frontend/src/api/demo/month-readings.csv',
]
START = datetime(2026, 11, 3, tzinfo=timezone.utc)
END = datetime(2026, 12, 2, 6, tzinfo=timezone.utc)  # the export's first reading is at 06:06
SEED = 20261202

COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
WEEKDAY_TRAFFIC = [0.06, 0.04, 0.03, 0.03, 0.05, 0.15, 0.45, 0.95, 1.10, 0.85, 0.75, 0.78,
                   0.82, 0.80, 0.82, 0.92, 1.05, 1.12, 0.95, 0.70, 0.52, 0.40, 0.28, 0.14]
WEEKEND_TRAFFIC = [0.10, 0.07, 0.05, 0.04, 0.04, 0.07, 0.15, 0.30, 0.48, 0.62, 0.74, 0.82,
                   0.86, 0.86, 0.84, 0.82, 0.80, 0.76, 0.66, 0.55, 0.45, 0.38, 0.28, 0.18]
SITE_TYPES = {
    'urban_roadside': dict(traffic=360, free_speed=38, no2=1.0, pm=1.0, ozone=0.0),
    'urban_centre': dict(traffic=290, free_speed=30, no2=0.9, pm=0.95, ozone=2.0),
    'suburban_roadside': dict(traffic=270, free_speed=44, no2=0.75, pm=0.9, ozone=5.0),
    'urban_background': dict(traffic=230, free_speed=40, no2=0.55, pm=0.8, ozone=8.0),
}
# The busiest roads carry more traffic than their type suggests.
TRAFFIC_SCALE = {'MCR-003': 1.25, 'MCR-006': 1.2, 'MCR-007': 1.15, 'MCR-008': 1.1}
# (site, first hour, hours) when a pod asked for a calibration check.
CALIBRATION_CHECKS = [('MCR-003', datetime(2026, 11, 12, 9, tzinfo=timezone.utc), 6),
                      ('MCR-006', datetime(2026, 11, 19, 2, tzinfo=timezone.utc), 3),
                      ('MCR-009', datetime(2026, 11, 25, 13, tzinfo=timezone.utc), 4),
                      ('MCR-010', datetime(2026, 11, 29, 10, tzinfo=timezone.utc), 2)]

rng = random.Random(SEED)


def clamp(value, low, high):
    return max(low, min(high, value))


def one_decimal(value):
    text = f'{value:.1f}'
    return '0.0' if text == '-0.0' else text


def two_decimals(value):
    """Two places, without a trailing zero: 0.50 is written 0.5, as in the export."""
    text = f'{value:.2f}'
    return text[:-1] if text.endswith('0') else text


def read_export():
    with EXPORT.open(newline='') as handle:
        rows = list(csv.DictReader(handle))
    positions = defaultdict(list)
    sites = {}
    for row in rows:
        positions[row['sensor_id']].append((float(row['lat']), float(row['long'])))
        sites[row['sensor_id']] = (row['location_name'], row['site_type'])
    centres = {site: (sum(p[0] for p in points) / len(points), sum(p[1] for p in points) / len(points))
               for site, points in positions.items()}
    return rows, sites, centres


def daily_weather(days):
    """City-wide weather for each day: mean temperature, wind, pressure, prevailing direction."""
    weather = []
    pressure = 1012.0
    for day in range(days):
        date = START + timedelta(days=day)
        cold_spell = 1.0 if 15 <= day <= 21 else 0.0  # 18 to 24 November
        stormy = day in (6, 7, 24)  # 9-10 and 27 November
        temperature = 10.0 - 0.13 * day + rng.uniform(-1.4, 1.4) - 6.5 * cold_spell
        wind = clamp(rng.gauss(4.0, 1.4), 1.5, 7.0)
        if cold_spell:
            wind = rng.uniform(0.6, 1.8)
        if stormy:
            wind = rng.uniform(8.0, 10.5)
        pressure += rng.gauss(0, 4.0)
        pressure = clamp(pressure, 992, 1030)
        if cold_spell:
            pressure = clamp(pressure + 3.0, 1022, 1036)
        if stormy:
            pressure = rng.uniform(986, 995)
        if cold_spell:
            direction = rng.choice(['E', 'NE', 'SE', 'E'])
        elif stormy:
            direction = rng.choice(['SW', 'W', 'SW'])
        else:
            direction = rng.choice(['SW', 'W', 'SW', 'NW', 'S', 'W', 'SE', 'N'])
        weather.append(dict(date=date, temperature=temperature, wind=wind, pressure=pressure,
                            direction=direction, cold_spell=cold_spell))
    return weather


def smoke(moment):
    """PM2.5 from Bonfire Night and the weekend displays after it, in µg/m³."""
    events = [(datetime(2026, 11, 5, 21, 30, tzinfo=timezone.utc), 95.0, 2.6),
              (datetime(2026, 11, 7, 21, 0, tzinfo=timezone.utc), 28.0, 2.0),
              (datetime(2026, 11, 8, 20, 30, tzinfo=timezone.utc), 16.0, 1.8)]
    total = 0.0
    for peak, height, width in events:
        hours = (moment - peak).total_seconds() / 3600
        total += height * math.exp(-0.5 * (hours / width) ** 2)
    return total


def generate():
    export, sites, centres = read_export()
    days = (END - START).days + 1
    weather = daily_weather(days)
    pods = {site: dict(battery=rng.uniform(4.08, 4.18), signal=rng.uniform(-88, -58),
                       pressure_bias=rng.uniform(-9, 9), minute=index * 5 % 50 + rng.randint(0, 4))
            for index, site in enumerate(sorted(sites))}
    regional_pm = [clamp(rng.gauss(8.5, 2.5), 4.0, 14.0) for _ in range(days)]

    rows = []
    moment = START
    while moment < END:
        day = (moment - START).days
        hour = moment.hour
        today = weather[day]
        tomorrow = weather[min(day + 1, days - 1)]
        blend = hour / 24
        mean_temperature = today['temperature'] * (1 - blend) + tomorrow['temperature'] * blend
        amplitude = 2.0 + 2.5 * today['cold_spell']
        temperature = mean_temperature + amplitude * math.cos(2 * math.pi * (hour - 14) / 24) + rng.gauss(0, 0.4)
        wind = clamp(today['wind'] * (1 - blend) + tomorrow['wind'] * blend
                     + 0.6 * math.sin(math.pi * (hour - 8) / 12) * (6 <= hour <= 20) + rng.gauss(0, 0.5), 0.2, 14.0)
        still_air = clamp(1.9 / (wind + 0.7), 0.25, 2.2)
        night_or_morning = 1.0 if hour <= 9 or hour >= 20 else 0.4
        inversion = 1 + 0.9 * today['cold_spell'] * night_or_morning
        weekend = moment.weekday() >= 5
        profile = WEEKEND_TRAFFIC if weekend else WEEKDAY_TRAFFIC

        for site in sorted(sites):
            name, site_type = sites[site]
            kind = SITE_TYPES[site_type]
            pod = pods[site]
            stamp = moment + timedelta(minutes=pod['minute'] + rng.randint(-1, 2), seconds=rng.randint(0, 59))

            base = kind['traffic'] * TRAFFIC_SCALE.get(site, 1.0)
            vehicles = max(0, round(base * profile[hour] * rng.uniform(0.88, 1.12) * (0.92 if today['cold_spell'] else 1.0)))
            share = vehicles / base
            speed = clamp(kind['free_speed'] * (1 - 0.55 * (share / 1.15) ** 2) + rng.gauss(0, 2.0), 6.0, 62.0)

            no2 = (11 + 7 * still_air + kind['no2'] * 58 * share * still_air ** 0.6 * inversion) * rng.uniform(0.9, 1.1)
            no2 = clamp(no2 if no2 <= 100 else 100 + 0.45 * (no2 - 100), 6.0, 190.0)  # peaks level off
            nitric_oxide = no2 * (0.25 + 0.7 * share) * rng.uniform(0.85, 1.15)
            ozone = (46 + kind['ozone'] + 7 * min(wind, 8) / 8 - 9 * today['cold_spell']
                     + 6 * math.sin(math.pi * (hour - 9) / 12) * (9 <= hour <= 21)) - 0.6 * (no2 - 14)
            ozone += rng.gauss(0, 2.5)
            zero_filled = ozone < 2.0
            ozone = 0.0 if zero_filled else ozone
            carbon_monoxide = clamp(0.28 + 0.0115 * no2 + rng.gauss(0, 0.04), 0.15, 3.0)
            carbon_dioxide = 416 + 0.95 * no2 + 14 * still_air + rng.gauss(0, 4)

            evening_fires = 7.0 * today['cold_spell'] * (1.0 if 17 <= hour <= 23 else 0.3)
            fog = 11.0 * today['cold_spell'] * night_or_morning
            pm25 = (regional_pm[day] + fog + evening_fires + kind['pm'] * 5.5 * share * still_air ** 0.5
                    + smoke(moment) * (1.15 if site_type.startswith('suburban') else 1.0)) * rng.uniform(0.88, 1.12)
            pm10 = pm25 * (1.3 if smoke(moment) > 20 else rng.uniform(1.45, 1.75)) + 1.5 + 0.5 * wind + rng.gauss(0, 1.2)

            humidity = clamp(84 - 2.2 * (temperature - mean_temperature) + 8 * today['cold_spell'] + rng.gauss(0, 2.5), 45, 99.5)
            pressure = clamp(today['pressure'] * (1 - blend) + tomorrow['pressure'] * blend + pod['pressure_bias'] + rng.gauss(0, 1.5), 975, 1040)
            direction_index = COMPASS.index(today['direction']) + rng.choice([-1, 0, 0, 0, 1])
            direction = COMPASS[direction_index % len(COMPASS)]

            pod['battery'] -= rng.uniform(0.0005, 0.0009)
            if pod['battery'] < 3.68:
                pod['battery'] = rng.uniform(4.12, 4.18)  # pack swapped
            battery = pod['battery'] + rng.gauss(0, 0.01)
            signal = round(clamp(pod['signal'] + rng.gauss(0, 3.5), -110, -45))

            checking = any(site == who and first <= moment < first + timedelta(hours=hours)
                           for who, first, hours in CALIBRATION_CHECKS)
            flags = (['O3_ZERO_FILLED'] if zero_filled else []) + (['SENSOR_CHECK_CAL'] if checking else [])
            latitude, longitude = centres[site]

            rows.append({
                'guid': str(uuid.UUID(int=rng.getrandbits(128), version=4)),
                'sensor_id': site,
                'location_name': name,
                'time_stamp': stamp.strftime('%Y-%m-%dT%H:%M:%SZ'),
                'lat': f'{latitude + rng.uniform(-0.00012, 0.00012):.6f}',
                'long': f'{longitude + rng.uniform(-0.00012, 0.00012):.6f}',
                'site_type': site_type,
                'CO2_ppm': one_decimal(carbon_dioxide),
                'O3_ugm3': one_decimal(ozone),
                'NO_ugm3': one_decimal(nitric_oxide),
                'NO2_ugm3': one_decimal(no2),
                'NOx_ugm3': one_decimal(no2 + 1.53 * nitric_oxide),
                'CO_mgm3': two_decimals(carbon_monoxide),
                'PM2_5_ugm3': one_decimal(pm25),
                'PM10_ugm3': one_decimal(max(pm10, pm25)),
                'temperature_c': one_decimal(temperature),
                'humidity_pct': one_decimal(humidity),
                'pressure_hpa': one_decimal(pressure),
                'wind_speed_ms': one_decimal(wind),
                'wind_dir': direction,
                'vehicle_count_15min': str(vehicles),
                'avg_vehicle_speed_kmh': one_decimal(speed),
                'battery_v': two_decimals(battery),
                'signal_dbm': str(signal),
                'status': 'CHECK_CAL' if checking else 'OK',
                'qc_flag': ';'.join(flags) if flags else 'PASS',
            })
        moment += timedelta(hours=1)

    rows.sort(key=lambda row: row['time_stamp'])
    header = list(export[0].keys())
    for output in OUTPUTS:
        with output.open('w', newline='') as handle:
            writer = csv.DictWriter(handle, fieldnames=header, lineterminator='\n')
            writer.writeheader()
            writer.writerows(rows)
            writer.writerows(export)
        print(f'Wrote {len(rows) + len(export)} readings ({len(rows)} generated, {len(export)} from the export) to {output}')


if __name__ == '__main__':
    generate()
