import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { METRICS } from '../api/demo/catalog'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import type { LocationStatistics, MetricView, Overview } from '../api/types'
import { limitsFor } from '../lib/bands'
import { KpiTiles } from './KpiTiles'
import { summaryTiles, verdict } from './summary'

const [WHO, DAQI] = HEALTH_GUIDES
const metric = (code: string): MetricView => METRICS.find((entry) => entry.code === code)!

/** The figures of the cleaned sample export: 100 readings from 10 locations on 2 December 2026. */
const OVERVIEW: Overview = {
  readingCount: 100,
  sensorCount: 10,
  firstReading: '2026-12-02T06:06:05Z',
  lastReading: '2026-12-02T21:10:59Z',
  flaggedReadings: 7,
  statistics: {
    metric: 'NO2',
    average: 42.049,
    minimum: 21.7,
    maximum: 79.8,
    samples: 100,
    zeroFilledSamples: 0,
    peak: {
      sensorId: 'MCR-006',
      locationName: 'Regent Road, Salford',
      timestamp: '2026-12-02T08:16:44Z',
      value: 79.8,
    },
    bands: { guide: 'WHO_2021', limits: { safeUpTo: 25, warningUpTo: 50, averaging: '24-hour mean' }, safe: 12, warning: 58, high: 30 },
  },
}

const location = (sensorId: string, average: number): LocationStatistics => ({
  sensorId,
  locationName: `Site ${sensorId}`,
  siteType: 'urban_roadside',
  latitude: 53.47,
  longitude: -2.24,
  average,
  minimum: average - 5,
  maximum: average + 5,
  samples: 10,
  latestValue: average,
  latestAt: '2026-12-02T21:01:00Z',
})

const LOCATIONS = [location('MCR-001', 21.4), location('MCR-004', 41.2), location('MCR-007', 50.3)]

describe('KpiTiles', () => {
  it('leads with the health level of the average and splits the readings by band', () => {
    render(<KpiTiles overview={OVERVIEW} metric={metric('NO2')} guide={WHO} limits={limitsFor(WHO, 'NO2')} locations={LOCATIONS} />)

    expect(screen.getByRole('heading', { name: 'Air quality level' })).toBeInTheDocument()
    expect(screen.getByText('Warning', { selector: '.hero-band' })).toBeInTheDocument()
    expect(screen.getByText('42.0 µg/m³ on average')).toBeInTheDocument()
    expect(screen.getByText('Above the safe level of 25 µg/m³, up to the high level of 50 µg/m³.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '12 safe, 58 warning and 30 high readings' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /source/i })).toHaveAttribute('href', WHO!.sourceUrl)
  })

  it('counts locations above the safe level and flags data-quality checks', () => {
    render(<KpiTiles overview={OVERVIEW} metric={metric('NO2')} guide={WHO} limits={limitsFor(WHO, 'NO2')} locations={LOCATIONS} />)

    const locationsTile = screen.getByRole('group', { name: 'Locations above safe' })
    expect(locationsTile).toHaveTextContent('2 of 3')
    expect(within(locationsTile).getByText('High')).toHaveClass('band-badge')

    const peakTile = screen.getByRole('group', { name: 'Highest Nitrogen dioxide' })
    expect(peakTile).toHaveTextContent('79.8 µg/m³')
    expect(peakTile).toHaveTextContent('Regent Road')

    const checksTile = screen.getByRole('group', { name: 'Calibration checks' })
    expect(checksTile).toHaveTextContent('7')
    expect(checksTile).toHaveTextContent('Check')
  })

  it('rates the same average as safe under the UK index', () => {
    const overview = { ...OVERVIEW, statistics: { ...OVERVIEW.statistics, bands: null } }
    render(<KpiTiles overview={overview} metric={metric('NO2')} guide={DAQI} limits={limitsFor(DAQI, 'NO2')} locations={LOCATIONS} />)

    expect(screen.getByText('Safe', { selector: '.hero-band' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Locations above safe' })).toHaveTextContent('0 of 3')
  })

  it('says when a variable has no health levels', () => {
    const overview = { ...OVERVIEW, statistics: { ...OVERVIEW.statistics, metric: 'TEMPERATURE', average: 6.4, bands: null } }
    render(<KpiTiles overview={overview} metric={metric('TEMPERATURE')} guide={WHO} limits={undefined} locations={LOCATIONS} />)

    expect(screen.getByText('No health levels')).toBeInTheDocument()
    expect(screen.getByText('6.4 °C on average')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Locations above safe' })).toHaveTextContent('no health levels for this variable')
  })

  it('explains an empty selection', () => {
    const overview: Overview = {
      ...OVERVIEW,
      readingCount: 0,
      sensorCount: 0,
      firstReading: null,
      lastReading: null,
      flaggedReadings: 0,
      statistics: { ...OVERVIEW.statistics, average: null, minimum: null, maximum: null, samples: 0, peak: null, bands: null },
    }
    render(<KpiTiles overview={overview} metric={metric('NO2')} guide={WHO} limits={limitsFor(WHO, 'NO2')} locations={[]} />)

    expect(screen.getByText('No readings match the current filters.')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Time covered (UK)' })).toHaveTextContent('no readings')
  })

  it('gives a span of several days as dates, with the year and the number of days', () => {
    const month = { ...OVERVIEW, firstReading: '2026-11-03T00:02:02Z', lastReading: '2026-12-02T21:10:59Z' }
    const span = summaryTiles({ overview: month, metric: metric('NO2'), limits: undefined, locations: LOCATIONS }).find((tile) => tile.key === 'span')

    expect(span).toMatchObject({ value: '3\u00a0Nov–2\u00a0Dec', detail: '2026 · 30 days' })
    const peak = summaryTiles({ overview: month, metric: metric('NO2'), limits: undefined, locations: LOCATIONS }).find((tile) => tile.key === 'peak')
    expect(peak?.detail).toBe('Regent Road at 08:16 on 2\u00a0Dec')
    const acrossYears = { ...OVERVIEW, firstReading: '2026-12-30T10:00:00Z', lastReading: '2027-01-02T09:00:00Z' }
    expect(summaryTiles({ overview: acrossYears, metric: metric('NO2'), limits: undefined, locations: LOCATIONS })[1]).toMatchObject({
      value: '30 Dec 2026–2 Jan 2027',
      detail: '4 days',
    })
  })

  it('works out the verdict and the tiles as plain data', () => {
    const limits = limitsFor(WHO, 'NO2')
    expect(verdict(OVERVIEW, limits)).toEqual({ kind: 'graded', band: 'WARNING', average: 42.049, limits })
    expect(verdict(OVERVIEW, undefined)).toEqual({ kind: 'ungraded', average: 42.049 })

    const tiles = summaryTiles({ overview: OVERVIEW, metric: metric('NO2'), limits, locations: LOCATIONS })
    expect(tiles.map((tile) => tile.key)).toEqual(['readings', 'span', 'peak', 'locations', 'flagged', 'zero-filled'])
    expect(tiles.find((tile) => tile.key === 'locations')?.note).toEqual({ kind: 'band', band: 'HIGH' })
    expect(tiles.find((tile) => tile.key === 'zero-filled')?.note).toBeUndefined()
  })
})
