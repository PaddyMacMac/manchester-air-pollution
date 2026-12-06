import { describe, expect, it } from 'vitest'
import type { LocationStatistics, SensorSeries } from '../../api/types'
import { allSitesAverage, rankedSites } from './siteSeries'

const point = (timestamp: string, average: number, samples: number) => ({ timestamp, average, minimum: average, maximum: average, samples })

const series = (sensorId: string, points: SensorSeries['points']): SensorSeries => ({ sensorId, locationName: sensorId, points })

const site = (sensorId: string, average: number): LocationStatistics => ({ sensorId, average }) as LocationStatistics

describe('rankedSites', () => {
  it('lists the sites with readings to draw, highest average first', () => {
    const drawn = [series('MCR-001', []), series('MCR-003', []), series('MCR-009', [])]
    const ranked = rankedSites([site('MCR-009', 28.5), site('MCR-003', 39.2), site('MCR-004', 50), site('MCR-001', 39.1)], drawn)
    expect(ranked.map((entry) => entry.sensorId)).toEqual(['MCR-003', 'MCR-001', 'MCR-009'])
  })
})

describe('allSitesAverage', () => {
  it('averages the sites at each time, weighted by their readings', () => {
    const averages = allSitesAverage([
      series('MCR-001', [point('2026-12-01T00:00:00Z', 30, 3), point('2026-12-02T00:00:00Z', 20, 1)]),
      series('MCR-002', [point('2026-12-01T00:00:00Z', 10, 1)]),
    ])
    expect(averages.get('2026-12-01T00:00:00Z')).toBe(25)
    expect(averages.get('2026-12-02T00:00:00Z')).toBe(20)
  })
})
