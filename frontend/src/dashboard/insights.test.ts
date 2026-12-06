import { describe, expect, it } from 'vitest'
import type { BandLimits, HourlyProfilePoint, LocationStatistics } from '../api/types'
import { dailyRhythm, gaugePosition, gaugeScale, locationRange, niceCeiling } from './insights'

const WHO_NO2: BandLimits = { safeUpTo: 25, warningUpTo: 50, averaging: '24-hour mean' }

const point = (siteType: string, hourOfDay: number, average: number, samples: number): HourlyProfilePoint => ({ siteType, hourOfDay, average, samples })

const location = (sensorId: string, average: number): LocationStatistics => ({
  sensorId,
  locationName: sensorId,
  siteType: 'URBAN_ROADSIDE',
  latitude: 53.48,
  longitude: -2.24,
  average,
  minimum: 0,
  maximum: average * 2,
  samples: 10,
  latestValue: average,
  latestAt: '2026-12-02T21:00:00Z',
})

describe('dashboard infographics', () => {
  it('averages each hour over the site types, weighted by readings', () => {
    const rhythm = dailyRhythm(
      [point('URBAN_ROADSIDE', 8, 60, 3), point('URBAN_BACKGROUND', 8, 40, 1), point('URBAN_ROADSIDE', 3, 18, 2), point('URBAN_ROADSIDE', 12, 30, 0)],
      WHO_NO2,
    )

    expect(rhythm?.hours.map((hour) => hour.hour)).toEqual([3, 8])
    expect(rhythm?.worst).toEqual({ hour: 8, average: 55, band: 'HIGH' })
    expect(rhythm?.cleanest).toEqual({ hour: 3, average: 18, band: 'SAFE' })
  })

  it('has no rhythm without readings', () => {
    expect(dailyRhythm([], WHO_NO2)).toBeUndefined()
  })

  it('finds the most and least polluted locations', () => {
    const range = locationRange([location('A', 30), location('B', 40), location('C', 20)])

    expect(range?.highest.sensorId).toBe('B')
    expect(range?.lowest.sensorId).toBe('C')
    expect(range?.ratio).toBe(2)
    expect(locationRange([])).toBeUndefined()
  })

  it('builds a gauge with room past the high limit and the largest value', () => {
    expect(gaugeScale(WHO_NO2, [35.9])).toEqual({ max: 100, safeEnd: 0.25, warningEnd: 0.5 })
    expect(gaugeScale(WHO_NO2, [155]).max).toBe(200)
    expect(gaugePosition(250, gaugeScale(WHO_NO2, []))).toBe(1)
  })

  it('rounds scale ends up to friendly numbers', () => {
    expect(niceCeiling(70)).toBe(100)
    expect(niceCeiling(167.4)).toBe(200)
    expect(niceCeiling(22)).toBe(25)
    expect(niceCeiling(0)).toBe(1)
  })
})
