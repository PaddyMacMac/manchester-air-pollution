import type { CsvLine } from '../../lib/csv'
import type { SensorStatus } from '../types'
import { METRIC_COLUMNS, POLLUTANT_CODES } from './catalog'

/**
 * Browser copy of the backend's ReadingRowMapper and BatchScreen rules, so the preview validates
 * and cleans files the same way: same required columns, ranges, ozone placeholder and qc_flag handling.
 */

export interface DemoReading {
  readonly readingId: string
  readonly sensorId: string
  readonly locationName: string
  readonly siteType: string
  readonly timestamp: number
  readonly status: SensorStatus
  readonly latitude: number
  readonly longitude: number
  /** Metric API code → value. */
  readonly values: Readonly<Record<string, number>>
  readonly zeroFilled: ReadonlySet<string>
}

export type LineResult =
  | { readonly kind: 'accepted'; readonly line: number; readonly reading: DemoReading }
  | { readonly kind: 'rejected'; readonly line: number; readonly errors: readonly string[] }

const REQUIRED = [
  'guid', 'sensor_id', 'location_name', 'time_stamp', 'lat', 'long', 'site_type',
  ...METRIC_COLUMNS.map((metric) => metric.column),
  'wind_dir', 'status',
]
const SITE_TYPES = new Set([
  'URBAN_CENTRE', 'URBAN_ROADSIDE', 'URBAN_BACKGROUND', 'URBAN_INDUSTRIAL',
  'SUBURBAN_ROADSIDE', 'SUBURBAN_BACKGROUND', 'RURAL_BACKGROUND', 'KERBSIDE',
])
const WIND = new Set(['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'])
const STATUSES = new Set(['OK', 'CHECK_CAL', 'FAULT'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ZONED_TIMESTAMP = /(Z|[+-]\d{2}:?\d{2})$/
const RANGES: Readonly<Record<string, readonly [number, number]>> = {
  lat: [-90, 90],
  long: [-180, 180],
  temperature_c: [-60, 60],
  humidity_pct: [0, 100],
  pressure_hpa: [800, 1100],
  wind_speed_ms: [0, 100],
  vehicle_count_15min: [0, Number.MAX_SAFE_INTEGER],
  avg_vehicle_speed_kmh: [0, 250],
  battery_v: [0, 10],
  signal_dbm: [-150, 0],
}
const CONCENTRATION: readonly [number, number] = [0, 100_000]
const WHOLE_NUMBERS = new Set(['vehicle_count_15min', 'signal_dbm'])
/** In the AQMesh readings, an ozone cell that bottoms out holds the bare integer 2. */
const OZONE_PLACEHOLDER = '2'

/** Same lenient form as the backend's Codes.normalise: "check-cal" → "CHECK_CAL". */
const normaliseCode = (value: string): string => value.trim().toUpperCase().replace(/[-. ]/g, '_')

export function missingColumns(headers: readonly string[]): string[] {
  const present = new Set(headers.map((header) => header.trim().toLowerCase()))
  return REQUIRED.filter((column) => !present.has(column.toLowerCase()))
}

export function mapLine(headers: readonly string[], line: CsvLine): LineResult {
  const cells = new Map(headers.map((header, index) => [header.trim().toLowerCase(), (line.cells[index] ?? '').trim()]))
  const errors: string[] = []
  if (line.cells.length !== headers.length) {
    errors.push(`expected ${headers.length} values but found ${line.cells.length}`)
  }

  const text = (column: string): string => {
    const value = cells.get(column.toLowerCase()) ?? ''
    if (value === '') errors.push(`${column}: value is missing`)
    return value
  }
  const number = (column: string): number => {
    const raw = text(column)
    if (raw === '') return Number.NaN
    const value = Number(raw)
    const [min, max] = RANGES[column] ?? CONCENTRATION
    if (!Number.isFinite(value)) {
      errors.push(`${column}: '${raw}' is not a number`)
    } else if (value < min || value > max) {
      errors.push(`${column}: ${raw} is outside the allowed range ${min} to ${max}`)
    } else if (WHOLE_NUMBERS.has(column) && !Number.isInteger(value)) {
      errors.push(`${column}: ${raw} is not a whole number`)
    }
    return value
  }
  const code = (column: string, allowed: ReadonlySet<string>, expected: string): string => {
    const raw = text(column)
    const value = normaliseCode(raw)
    if (raw !== '' && !allowed.has(value)) {
      errors.push(`${column}: '${raw}' is not recognised; expected ${expected}`)
    }
    return value
  }

  const readingId = text('guid')
  if (readingId !== '' && !UUID.test(readingId)) errors.push(`guid: '${readingId}' is not a valid UUID`)
  const sensorId = text('sensor_id')
  const locationName = text('location_name')
  const siteType = code('site_type', SITE_TYPES, 'a site type such as urban_roadside').toLowerCase()
  const stamp = text('time_stamp')
  const timestamp = Date.parse(stamp)
  if (stamp !== '' && (Number.isNaN(timestamp) || !ZONED_TIMESTAMP.test(stamp))) {
    errors.push(`time_stamp: '${stamp}' is not an ISO-8601 timestamp with a time zone, e.g. 2026-12-02T06:06:05Z`)
  }
  const latitude = number('lat')
  const longitude = number('long')
  const status = code('status', STATUSES, 'OK, CHECK_CAL or FAULT') as SensorStatus
  const flaggedAsZeroFilled = zeroFilledFlags(cells.get('qc_flag') ?? '')

  const values: Record<string, number> = {}
  const zeroFilled = new Set<string>()
  for (const metric of METRIC_COLUMNS) {
    const isPlaceholder = metric.code === 'O3' && cells.get(metric.column.toLowerCase()) === OZONE_PLACEHOLDER
    values[metric.code] = isPlaceholder ? 0 : number(metric.column)
    if (isPlaceholder || (POLLUTANT_CODES.includes(metric.code) && flaggedAsZeroFilled.has(metric.code))) {
      zeroFilled.add(metric.code)
    }
    if (metric.code === 'WIND_SPEED') {
      code('wind_dir', WIND, 'a compass point such as SW')
    }
  }

  if (errors.length > 0) {
    return { kind: 'rejected', line: line.line, errors }
  }
  return {
    kind: 'accepted',
    line: line.line,
    reading: {
      readingId: readingId.toLowerCase(),
      sensorId,
      locationName,
      siteType,
      timestamp,
      status,
      latitude,
      longitude,
      values,
      zeroFilled,
    },
  }
}

/** Same rules as BatchScreen: later duplicates of a guid or sensor+time, or a moved sensor, are rejected. */
export function screen(results: readonly LineResult[]): LineResult[] {
  const ids = new Map<string, number>()
  const slots = new Map<string, number>()
  const sensors = new Map<string, { readonly description: string; readonly line: number }>()
  return results.map((result) => {
    if (result.kind === 'rejected') return result
    const { reading, line } = result
    const errors: string[] = []
    const description = `'${reading.locationName}' (${reading.siteType})`
    const slot = `${reading.sensorId}|${reading.timestamp}`
    const sameId = ids.get(reading.readingId)
    const sameSlot = slots.get(slot)
    const first = sensors.get(reading.sensorId)
    if (sameId !== undefined) {
      errors.push(`guid: ${reading.readingId} already appears on line ${sameId}`)
    }
    if (sameSlot !== undefined) {
      const at = new Date(reading.timestamp).toISOString().replace('.000Z', 'Z')
      errors.push(`time_stamp: sensor ${reading.sensorId} already has a reading at ${at} on line ${sameSlot}`)
    }
    if (first && first.description !== description) {
      errors.push(`sensor_id: ${reading.sensorId} is ${first.description} on line ${first.line} but ${description} here`)
    }
    if (errors.length > 0) return { kind: 'rejected', line, errors }
    ids.set(reading.readingId, line)
    slots.set(slot, line)
    if (!first) sensors.set(reading.sensorId, { description, line })
    return result
  })
}

function zeroFilledFlags(qcFlag: string): Set<string> {
  return new Set(
    qcFlag
      .split(/[;,|\s]+/)
      .map(normaliseCode)
      .filter((token) => token.endsWith('_ZERO_FILLED'))
      .map((token) => token.slice(0, -'_ZERO_FILLED'.length)),
  )
}
