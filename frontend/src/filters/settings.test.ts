import { describe, expect, it } from 'vitest'
import type { SensorSummary } from '../api/types'
import {
  activePreset,
  clearFilters,
  dataSpan,
  DEFAULT_SETTINGS,
  hasFilters,
  isInverted,
  locationSummary,
  presetRange,
  resolveBucket,
  searchLocations,
  toggleLocation,
  toReadingFilter,
} from './settings'

const sensor = (sensorId: string, locationName: string, siteType: string, firstReading: string, lastReading: string): SensorSummary => ({
  sensorId,
  locationName,
  siteType,
  latitude: 53.47,
  longitude: -2.24,
  readingCount: 10,
  firstReading,
  lastReading,
})

const SENSORS = [
  sensor('MCR-002', 'Piccadilly Gardens', 'urban_centre', '2026-12-02T06:10:00Z', '2026-12-02T21:10:59Z'),
  sensor('MCR-007', 'Princess Road / Moss Side', 'urban_roadside', '2026-12-02T06:06:05Z', '2026-12-02T20:58:00Z'),
  sensor('MCR-009', 'Trafford Road / MediaCityUK', 'urban_background', '2026-12-02T06:30:00Z', '2026-12-02T21:01:00Z'),
]
const ALL = SENSORS.map((entry) => entry.sensorId)

describe('the data span and date presets', () => {
  const span = dataSpan(SENSORS)

  it('spans the first to the last reading of any sensor', () => {
    expect(span).toEqual({ first: '2026-12-02T06:06:05.000Z', last: '2026-12-02T21:10:59.000Z' })
    expect(dataSpan([])).toEqual({ first: null, last: null })
  })

  it('counts presets back from the newest reading, in UK time', () => {
    expect(presetRange('all', span)).toEqual({ from: '', to: '' })
    expect(presetRange('day', span)).toEqual({ from: '2026-12-01T21:10', to: '' })
    expect(activePreset({ from: '2026-12-01T21:10', to: '' }, span)).toBe('day')
    expect(activePreset({ from: '2026-12-02T07:00', to: '' }, span)).toBeUndefined()
  })
})

describe('the automatic time interval', () => {
  const month = { first: '2026-11-03T00:02:02Z', last: '2026-12-02T21:10:59Z' }
  const auto = (from = '', to = '') => resolveBucket({ bucket: 'AUTO', from, to }, month)

  it('fits the interval to the length of the date range', () => {
    expect(auto()).toBe('DAY')
    expect(auto('2026-11-25T21:10')).toBe('HOUR')
    expect(auto('2026-12-01T21:10')).toBe('RAW')
    expect(auto('2026-11-30T21:10', '2026-12-02T21:10')).toBe('RAW')
    expect(resolveBucket({ bucket: 'AUTO', from: '', to: '' }, { first: '2026-01-01T00:00:00Z', last: '2026-12-02T00:00:00Z' })).toBe('WEEK')
  })

  it('keeps an interval chosen by hand, and shows every reading when there is no data', () => {
    expect(resolveBucket({ bucket: 'HOUR', from: '', to: '' }, month)).toBe('HOUR')
    expect(resolveBucket({ bucket: 'RAW', from: '', to: '' }, month)).toBe('RAW')
    expect(resolveBucket({ bucket: 'AUTO', from: '', to: '' }, { first: null, last: null })).toBe('RAW')
  })
})

describe('toReadingFilter', () => {
  it('reads the dates as UK wall-clock time and keeps the whole last minute', () => {
    const filter = toReadingFilter({ ...DEFAULT_SETTINGS, from: '2026-07-01T08:00', to: '2026-07-01T09:30' })
    expect(filter.from).toBe('2026-07-01T07:00:00.000Z')
    expect(filter.to).toBe('2026-07-01T08:30:59.999Z')
  })

  it('leaves out an inverted range instead of asking for nothing', () => {
    const settings = { ...DEFAULT_SETTINGS, from: '2026-12-02T12:00', to: '2026-12-02T08:00' }
    expect(isInverted(settings)).toBe(true)
    expect(toReadingFilter(settings)).toMatchObject({ from: undefined, to: undefined })
  })
})

describe('location search', () => {
  it('matches every word against the place, the site id and the site type', () => {
    expect(searchLocations(SENSORS, 'road').map((entry) => entry.sensorId)).toEqual(['MCR-007', 'MCR-009'])
    expect(searchLocations(SENSORS, 'road background').map((entry) => entry.sensorId)).toEqual(['MCR-009'])
    expect(searchLocations(SENSORS, 'mcr-002')).toHaveLength(1)
    expect(searchLocations(SENSORS, '  ')).toHaveLength(3)
  })

  it('treats everything ticked as no restriction and keeps the last location ticked', () => {
    expect(toggleLocation([], ALL, 'MCR-007')).toEqual(['MCR-002', 'MCR-009'])
    expect(toggleLocation(['MCR-002', 'MCR-009'], ALL, 'MCR-007')).toEqual([])
    expect(toggleLocation(['MCR-002'], ALL, 'MCR-002')).toEqual(['MCR-002'])
  })

  it('sums up the choice', () => {
    expect(locationSummary([], SENSORS)).toBe('All locations (3)')
    expect(locationSummary(['MCR-007'], SENSORS)).toBe('Princess Road / Moss Side')
    expect(locationSummary(['MCR-002', 'MCR-007'], SENSORS)).toBe('2 of 3 locations')
  })
})

describe('clearing filters', () => {
  it('drops what narrows the search but keeps what is shown', () => {
    const narrowed = { ...DEFAULT_SETTINGS, metric: 'PM2_5', guide: 'UK_DAQI', sensorIds: ['MCR-002'], level: 'HIGH' as const }
    expect(hasFilters(narrowed)).toBe(true)
    expect(clearFilters(narrowed)).toEqual({ ...DEFAULT_SETTINGS, metric: 'PM2_5', guide: 'UK_DAQI' })
    expect(hasFilters(clearFilters(narrowed))).toBe(false)
  })
})
