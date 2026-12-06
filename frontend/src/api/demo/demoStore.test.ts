import { beforeEach, describe, expect, it } from 'vitest'
import type { ReadingFilter } from '../types'
import { DemoStore } from './demoStore'
import monthOfReadings from './month-readings.csv?raw'
import sampleReadings from './sample-readings.csv?raw'

/** The same figures the backend's SQL returns for the 2 December 2026 export. */
const everything: ReadingFilter = { sensorIds: [], includeFlagged: true, includeZeroFilled: true }

describe('DemoStore with the 2 December 2026 export', () => {
  let store: DemoStore

  beforeEach(() => {
    store = new DemoStore()
    const report = store.importCsv(sampleReadings, 'sample.csv', 'FILE', 'test')
    expect(typeof report).not.toBe('string')
  })

  it('holds 100 readings from 10 sensors, 7 of them flagged', () => {
    const overview = store.overview(everything, 'NO2', 'WHO_2021')

    expect(overview.readingCount).toBe(100)
    expect(overview.sensorCount).toBe(10)
    expect(overview.flaggedReadings).toBe(7)
    expect(store.sensors()).toHaveLength(10)
  })

  it('finds the NO2 average and peak', () => {
    const { statistics } = store.overview(everything, 'NO2', 'WHO_2021')

    expect(statistics.average).toBe(42.049)
    expect(statistics.peak).toMatchObject({ sensorId: 'MCR-006', value: 79.8 })
  })

  it('counts samples per health band like the backend', () => {
    expect(store.overview(everything, 'NO2', 'WHO_2021').statistics.bands).toMatchObject({
      guide: 'WHO_2021',
      limits: { safeUpTo: 25, warningUpTo: 50 },
      safe: 12,
      warning: 58,
      high: 30,
    })
    expect(store.overview(everything, 'PM2_5', 'WHO_2021').statistics.bands).toMatchObject({ safe: 56, warning: 40, high: 4 })
    expect(store.overview(everything, 'NO2', 'UK_DAQI').statistics.bands).toMatchObject({ safe: 100, warning: 0, high: 0 })
    expect(store.overview(everything, 'TEMPERATURE', 'WHO_2021').statistics.bands).toBeNull()
    expect(store.overview(everything, 'CO', 'UK_DAQI').statistics.bands).toBeNull()
  })

  it('counts the five zero-filled ozone values and can leave them out', () => {
    expect(store.overview(everything, 'O3', 'WHO_2021').statistics.zeroFilledSamples).toBe(5)
    expect(store.overview({ ...everything, includeZeroFilled: false }, 'O3', 'WHO_2021').statistics).toMatchObject({
      samples: 95,
      minimum: 4,
    })
  })

  it('ranks Princess Road highest for NO2', () => {
    const [top] = store.locations(everything, 'NO2')

    expect(top).toMatchObject({ locationName: 'Princess Road / Moss Side', average: 50.29 })
  })

  it('correlates traffic with NO2 like PostgreSQL CORR does', () => {
    expect(store.correlation(everything, 'VEHICLE_COUNT', 'NO2')).toMatchObject({ coefficient: 0.8256, samples: 100 })
  })

  it('gives each location its latest reading, like the locations query', () => {
    const princessRoad = store.locations(everything, 'NO2').find((location) => location.sensorId === 'MCR-007')

    expect(princessRoad).toMatchObject({ average: 50.29, latestValue: 25 })
    expect(princessRoad?.latestAt.slice(0, 16)).toBe('2026-12-02T21:01')
  })

  it('pages the readings by health level like the readings endpoint', () => {
    const level = (band: 'SAFE' | 'WARNING' | 'HIGH') => store.readingsPage(everything, 0, 100, { metric: 'NO2', guide: 'WHO_2021', level: band })

    expect(level('SAFE').totalItems).toBe(12)
    expect(level('WARNING').totalItems).toBe(58)
    expect(level('HIGH').totalItems).toBe(30)
    expect(level('HIGH').items.every((row) => row.values.NO2 > 50)).toBe(true)
    expect(store.readingsPage({ ...everything, includeFlagged: false }, 0, 25).totalItems).toBe(93)
    expect(() => store.readingsPage(everything, 0, 25, { metric: 'TEMPERATURE', guide: 'WHO_2021', level: 'HIGH' })).toThrow(/no health levels/)
  })

  it('treats a second import of the same file as duplicates', () => {
    const again = store.importCsv(sampleReadings, 'again.csv', 'FILE', 'test')

    expect(again).toMatchObject({ rowsInserted: 0, rowsDuplicate: 100, status: 'SUCCEEDED' })
  })

  it('groups a day of readings into one daily point per sensor', () => {
    const series = store.timeSeries(everything, 'PM2_5', 'DAY')

    expect(series).toHaveLength(10)
    expect(series.every((sensor) => sensor.points.length === 1 && sensor.points[0].samples === 10)).toBe(true)
  })

  it('reports rejected lines with their line numbers', () => {
    const header = sampleReadings.split(/\r?\n/)[0]
    const line = sampleReadings.split(/\r?\n/)[1].replace('85.0', '185.0').replace('200b2903', '300b2903')

    const report = store.importCsv(`${header}\n${line}\n`, 'bad.csv', 'FILE', 'test')

    expect(report).toMatchObject({
      status: 'COMPLETED_WITH_ERRORS',
      rowsRejected: 1,
      errors: [{ lineNumber: 2, messages: ['humidity_pct: 185.0 is outside the allowed range 0 to 100'] }],
    })
  })

  it('fails a file without the required columns', () => {
    expect(store.importCsv('a,b\n1,2\n', 'wrong.csv', 'FILE', 'test')).toMatch(/^The file is missing required columns: guid/)
    expect(store.recentImports(1)[0]).toMatchObject({ status: 'FAILED', sourceName: 'wrong.csv' })
  })
})

/** The month the static version and the dev profile load: generated hours, then the 2 December export. */
describe('DemoStore with the month of readings', () => {
  let store: DemoStore

  beforeEach(() => {
    store = new DemoStore()
  })

  it('stores every line of the month, from 3 November to 2 December 2026', () => {
    const report = store.importCsv(monthOfReadings, 'month.csv', 'FILE', 'test')

    expect(report).toMatchObject({
      status: 'SUCCEEDED',
      rowsRead: 7120,
      rowsInserted: 7120,
      rowsRejected: 0,
      firstReadingAt: '2026-11-03T00:02:02.000Z',
      lastReadingAt: '2026-12-02T21:10:59.000Z',
    })
    const overview = store.overview(everything, 'NO2', 'WHO_2021')
    expect(overview).toMatchObject({ readingCount: 7120, sensorCount: 10, flaggedReadings: 22 })
    expect(overview.statistics).toMatchObject({ average: 35.852, peak: { sensorId: 'MCR-007', value: 155 } })
    expect(overview.statistics.bands).toMatchObject({ safe: 2409, warning: 3415, high: 1296 })
    expect(store.overview(everything, 'PM2_5', 'UK_DAQI').statistics.bands).toMatchObject({ safe: 7022, warning: 34, high: 64 })
  })

  it('already holds the 2 December export, so importing it again stores nothing', () => {
    store.importCsv(monthOfReadings, 'month.csv', 'FILE', 'test')

    expect(store.importCsv(sampleReadings, 'export.csv', 'FILE', 'test')).toMatchObject({ rowsInserted: 0, rowsDuplicate: 100 })
  })
})
