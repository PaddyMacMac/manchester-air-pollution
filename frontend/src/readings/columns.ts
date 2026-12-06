import type { MetricView } from '../api/types'

/** The table's variables, in this order after the one chosen in the filters. */
const DEFAULT_COLUMNS = ['NO2', 'NOX', 'PM2_5', 'PM10', 'O3', 'CO', 'CO2', 'VEHICLE_COUNT', 'VEHICLE_SPEED', 'TEMPERATURE', 'HUMIDITY']

const SHORT_HEADERS: Readonly<Record<string, string>> = {
  NOX: 'NOx',
  PM2_5: 'PM2.5',
  VEHICLE_COUNT: 'Vehicles',
  VEHICLE_SPEED: 'Speed',
  TEMPERATURE: 'Temp.',
  HUMIDITY: 'Humidity',
  PRESSURE: 'Pressure',
  WIND_SPEED: 'Wind',
  BATTERY: 'Battery',
  SIGNAL: 'Signal',
}

export function shortHeader(metric: MetricView): string {
  return SHORT_HEADERS[metric.code] ?? metric.code
}

/** The chosen variable first, then the usual columns. */
export function readingColumns(metrics: readonly MetricView[], chosen: string): readonly MetricView[] {
  const codes = [chosen, ...DEFAULT_COLUMNS.filter((code) => code !== chosen)]
  return codes.flatMap((code) => metrics.filter((metric) => metric.code === code))
}
