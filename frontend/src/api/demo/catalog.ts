import type { MetricView } from '../types'

/** Mirror of the backend's Metric enum, with the CSV column each metric is read from. */
export const METRIC_COLUMNS: ReadonlyArray<MetricView & { readonly column: string }> = [
  { code: 'CO2', label: 'Carbon dioxide', unit: 'ppm', category: 'POLLUTANT', column: 'CO2_ppm' },
  { code: 'O3', label: 'Ozone', unit: 'µg/m³', category: 'POLLUTANT', column: 'O3_ugm3' },
  { code: 'NO', label: 'Nitric oxide', unit: 'µg/m³', category: 'POLLUTANT', column: 'NO_ugm3' },
  { code: 'NO2', label: 'Nitrogen dioxide', unit: 'µg/m³', category: 'POLLUTANT', column: 'NO2_ugm3' },
  { code: 'NOX', label: 'Nitrogen oxides (as NO₂)', unit: 'µg/m³', category: 'POLLUTANT', column: 'NOx_ugm3' },
  { code: 'CO', label: 'Carbon monoxide', unit: 'mg/m³', category: 'POLLUTANT', column: 'CO_mgm3' },
  { code: 'PM2_5', label: 'Fine particulate matter (PM2.5)', unit: 'µg/m³', category: 'POLLUTANT', column: 'PM2_5_ugm3' },
  { code: 'PM10', label: 'Particulate matter (PM10)', unit: 'µg/m³', category: 'POLLUTANT', column: 'PM10_ugm3' },
  { code: 'TEMPERATURE', label: 'Temperature', unit: '°C', category: 'WEATHER', column: 'temperature_c' },
  { code: 'HUMIDITY', label: 'Relative humidity', unit: '%', category: 'WEATHER', column: 'humidity_pct' },
  { code: 'PRESSURE', label: 'Air pressure', unit: 'hPa', category: 'WEATHER', column: 'pressure_hpa' },
  { code: 'WIND_SPEED', label: 'Wind speed', unit: 'm/s', category: 'WEATHER', column: 'wind_speed_ms' },
  { code: 'VEHICLE_COUNT', label: 'Vehicles per 15 minutes', unit: 'vehicles', category: 'TRAFFIC', column: 'vehicle_count_15min' },
  { code: 'VEHICLE_SPEED', label: 'Average vehicle speed', unit: 'km/h', category: 'TRAFFIC', column: 'avg_vehicle_speed_kmh' },
  { code: 'BATTERY', label: 'Battery voltage', unit: 'V', category: 'DEVICE', column: 'battery_v' },
  { code: 'SIGNAL', label: 'Signal strength', unit: 'dBm', category: 'DEVICE', column: 'signal_dbm' },
]

export const METRICS: readonly MetricView[] = METRIC_COLUMNS.map(({ code, label, unit, category }) => ({
  code,
  label,
  unit,
  category,
}))

export const POLLUTANT_CODES = METRIC_COLUMNS.filter((metric) => metric.category === 'POLLUTANT').map(
  (metric) => metric.code,
)
