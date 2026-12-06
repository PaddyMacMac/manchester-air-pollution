import type { HealthBand, ReadingFilter, SensorSummary, TimeBucket } from '../api/types'
import { fromUkInputValue, humanise, toUkInputValue } from '../lib/format'

/** Quick date ranges, counted back from the newest reading so a historical export still shows data. */
export type RangePreset = 'all' | 'day' | 'week' | 'month'

export const RANGE_PRESETS: ReadonlyArray<{ readonly value: RangePreset; readonly label: string; readonly days?: number }> = [
  { value: 'all', label: 'All data' },
  { value: 'day', label: '24 hours', days: 1 },
  { value: 'week', label: '7 days', days: 7 },
  { value: 'month', label: '30 days', days: 30 },
]

/** The dashboard's time interval: a fixed one, or AUTO to fit the length of the date range. */
export type BucketChoice = 'AUTO' | TimeBucket

/** Each interval as it reads in a sentence. */
export const BUCKET_PHRASES: Readonly<Record<TimeBucket, string>> = {
  RAW: 'every reading',
  HOUR: 'hourly averages',
  DAY: 'daily averages',
  WEEK: 'weekly averages',
  MONTH: 'monthly averages',
}

export const BUCKETS: ReadonlyArray<{ readonly value: BucketChoice; readonly label: string }> = [
  { value: 'AUTO', label: 'Automatic' },
  { value: 'RAW', label: 'Every reading' },
  { value: 'HOUR', label: 'Hourly average' },
  { value: 'DAY', label: 'Daily average' },
  { value: 'WEEK', label: 'Weekly average' },
  { value: 'MONTH', label: 'Monthly average' },
]

/** The readings table can show only the rows where the chosen variable is at one health level. */
export type LevelChoice = 'ANY' | HealthBand

export const LEVEL_CHOICES: ReadonlyArray<{ readonly value: LevelChoice; readonly label: string }> = [
  { value: 'ANY', label: 'Any level' },
  { value: 'SAFE', label: 'Safe only' },
  { value: 'WARNING', label: 'Warning only' },
  { value: 'HIGH', label: 'High only' },
]

/** Everything the search and filter panel controls. The dashboard and the readings table share it. */
export interface FilterSettings {
  /** datetime-local values in UK time. Empty is open-ended: the field then shows the data's first or last reading. */
  readonly from: string
  readonly to: string
  /** Empty means all locations. */
  readonly sensorIds: readonly string[]
  /** The environmental variable: charted on the dashboard, highlighted in the readings table. */
  readonly metric: string
  readonly bucket: BucketChoice
  /** Health guide the safe, warning and high levels come from. */
  readonly guide: string
  readonly level: LevelChoice
  readonly includeFlagged: boolean
  readonly includeZeroFilled: boolean
}

export const DEFAULT_SETTINGS: FilterSettings = {
  from: '',
  to: '',
  sensorIds: [],
  metric: 'NO2',
  bucket: 'AUTO',
  guide: 'WHO_2021',
  level: 'ANY',
  includeFlagged: true,
  includeZeroFilled: true,
}

/** Clears what narrows the search (dates, locations, level, quality switches); keeps what is shown. */
export function clearFilters(settings: FilterSettings): FilterSettings {
  return { ...DEFAULT_SETTINGS, metric: settings.metric, bucket: settings.bucket, guide: settings.guide }
}

export function hasFilters(settings: FilterSettings): boolean {
  return (
    settings.from !== '' ||
    settings.to !== '' ||
    settings.sensorIds.length > 0 ||
    settings.level !== 'ANY' ||
    !settings.includeFlagged ||
    !settings.includeZeroFilled
  )
}

/** The first and last reading the sensors hold, as ISO instants. */
export interface DataSpan {
  readonly first: string | null
  readonly last: string | null
}

export function dataSpan(sensors: readonly SensorSummary[]): DataSpan {
  const instants = (pick: (sensor: SensorSummary) => string | null) =>
    sensors.map(pick).filter((value): value is string => value !== null).map(Date.parse)
  const firsts = instants((sensor) => sensor.firstReading)
  const lasts = instants((sensor) => sensor.lastReading)
  return {
    first: firsts.length > 0 ? new Date(Math.min(...firsts)).toISOString() : null,
    last: lasts.length > 0 ? new Date(Math.max(...lasts)).toISOString() : null,
  }
}

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

/** The From and To values a quick range stands for. */
export function presetRange(preset: RangePreset, span: DataSpan): Pick<FilterSettings, 'from' | 'to'> {
  const days = RANGE_PRESETS.find((entry) => entry.value === preset)?.days
  if (!days || !span.last) {
    return { from: '', to: '' }
  }
  return { from: toUkInputValue(new Date(Date.parse(span.last) - days * DAY_MS).toISOString()), to: '' }
}

/** The quick range the dates match, if any. */
export function activePreset(settings: Pick<FilterSettings, 'from' | 'to'>, span: DataSpan): RangePreset | undefined {
  return RANGE_PRESETS.find(({ value }) => {
    const range = presetRange(value, span)
    return range.from === settings.from && range.to === settings.to
  })?.value
}

/**
 * The interval AUTO stands for: every reading over two days or less, hourly averages up to ten days,
 * daily averages up to three months and weekly averages beyond, so each small chart shows a readable
 * line rather than hundreds of points.
 */
export function resolveBucket(settings: Pick<FilterSettings, 'bucket' | 'from' | 'to'>, span: DataSpan): TimeBucket {
  if (settings.bucket !== 'AUTO') {
    return settings.bucket
  }
  const filter = toReadingFilter({ ...DEFAULT_SETTINGS, from: settings.from, to: settings.to })
  const start = filter.from ?? span.first
  const end = filter.to ?? span.last
  if (!start || !end) {
    return 'RAW'
  }
  // Whole hours, so a range of exactly two days that keeps its last minute still counts as two days.
  const days = Math.round((Date.parse(end) - Date.parse(start)) / HOUR_MS) / 24
  return days <= 2 ? 'RAW' : days <= 10 ? 'HOUR' : days <= 92 ? 'DAY' : 'WEEK'
}

/** Both dates set, with the start after the end. Such a range is shown as invalid and not applied. */
export function isInverted({ from, to }: Pick<FilterSettings, 'from' | 'to'>): boolean {
  return from !== '' && to !== '' && from > to
}

/** The API filter for these settings. "To" includes its whole minute. */
export function toReadingFilter(settings: FilterSettings): ReadingFilter {
  const from = isInverted(settings) ? undefined : fromUkInputValue(settings.from)
  const toStart = isInverted(settings) ? undefined : fromUkInputValue(settings.to)
  return {
    from,
    to: toStart && new Date(Date.parse(toStart) + 59_999).toISOString(),
    sensorIds: settings.sensorIds,
    includeFlagged: settings.includeFlagged,
    includeZeroFilled: settings.includeZeroFilled,
  }
}

/** Locations whose name, site id or site type contain every word typed, in catalogue order. */
export function searchLocations(sensors: readonly SensorSummary[], text: string): readonly SensorSummary[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  return sensors.filter((sensor) => {
    const haystack = `${sensor.locationName} ${sensor.sensorId} ${humanise(sensor.siteType)}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

/** Ticks or unticks one location. Everything ticked is the same as no restriction; the last one stays ticked. */
export function toggleLocation(selected: readonly string[], all: readonly string[], sensorId: string): readonly string[] {
  const current = selected.length === 0 ? all : selected
  const next = current.includes(sensorId) ? current.filter((id) => id !== sensorId) : [...current, sensorId]
  if (next.length === 0) {
    return selected
  }
  return next.length === all.length ? [] : next
}

export function isLocationSelected(selected: readonly string[], sensorId: string): boolean {
  return selected.length === 0 || selected.includes(sensorId)
}

/** "All locations (10)", "Princess Road / Moss Side" or "3 of 10 locations". */
export function locationSummary(selected: readonly string[], sensors: readonly SensorSummary[]): string {
  if (selected.length === 0) {
    return `All locations (${sensors.length})`
  }
  if (selected.length === 1) {
    return sensors.find((sensor) => sensor.sensorId === selected[0])?.locationName ?? '1 location'
  }
  return `${selected.length} of ${sensors.length} locations`
}

/** Drops remembered locations the data no longer has, so an old selection never hides every reading. */
export function withKnownLocations(settings: FilterSettings, sensors: readonly SensorSummary[]): FilterSettings {
  const known = settings.sensorIds.filter((id) => sensors.some((sensor) => sensor.sensorId === id))
  return known.length === settings.sensorIds.length ? settings : { ...settings, sensorIds: known }
}
