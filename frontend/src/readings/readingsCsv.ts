import type { MetricView, ReadingRow } from '../api/types'

/** One CSV field: quoted when it holds a comma, quote or line break (RFC 4180). */
export function csvField(value: string | number | undefined): string {
  const text = value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** The rows on screen as CSV: identity and status first, then one column per variable with its unit. */
export function readingsCsv(rows: readonly ReadingRow[], columns: readonly MetricView[]): string {
  const header = ['timestamp_utc', 'sensor_id', 'location', 'site_type', 'status', ...columns.map((metric) => `${metric.code} (${metric.unit})`)]
  const lines = rows.map((row) => [
    row.timestamp,
    row.sensorId,
    row.locationName,
    row.siteType,
    row.status,
    ...columns.map((metric) => row.values[metric.code]),
  ])
  return [header, ...lines].map((fields) => fields.map(csvField).join(',')).join('\r\n') + '\r\n'
}

/** "readings-2026-12-06-page-1.csv": dated, so repeated downloads do not overwrite each other. */
export function readingsFileName(page: number, today: Date = new Date()): string {
  return `readings-${today.toISOString().slice(0, 10)}-page-${page + 1}.csv`
}
