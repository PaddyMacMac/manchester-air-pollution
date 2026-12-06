import { describe, expect, it } from 'vitest'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import { bandRange, bandSpans, classify, describeBand, findGuide, limitDecimals, limitLines, limitsFor, visibleLimits } from './bands'

const no2 = { safeUpTo: 25, warningUpTo: 50, averaging: '24-hour mean' }

describe('health bands', () => {
  it('puts a value equal to a limit in the lower band, like the backend', () => {
    expect(classify(25, no2)).toBe('SAFE')
    expect(classify(25.1, no2)).toBe('WARNING')
    expect(classify(50, no2)).toBe('WARNING')
    expect(classify(79.8, no2)).toBe('HIGH')
  })

  it('finds limits per guide and none for ungraded variables', () => {
    const who = findGuide(HEALTH_GUIDES, 'WHO_2021')
    const daqi = findGuide(HEALTH_GUIDES, 'UK_DAQI')

    expect(limitsFor(who, 'PM2_5')).toEqual({ safeUpTo: 15, warningUpTo: 25, averaging: '24-hour mean' })
    expect(limitsFor(daqi, 'NO2')?.safeUpTo).toBe(200)
    expect(limitsFor(who, 'TEMPERATURE')).toBeUndefined()
    expect(limitsFor(daqi, 'CO')).toBeUndefined()
    expect(findGuide(HEALTH_GUIDES, 'UNKNOWN')?.code).toBe('WHO_2021')
  })

  it('clips the bands to an axis domain', () => {
    expect(bandSpans(no2, [20, 80])).toEqual([
      { band: 'SAFE', from: 20, to: 25 },
      { band: 'WARNING', from: 25, to: 50 },
      { band: 'HIGH', from: 50, to: 80 },
    ])
    expect(bandSpans(no2, [0, 20])).toEqual([{ band: 'SAFE', from: 0, to: 20 }])
    expect(limitLines(no2, [20, 50])).toEqual([{ value: 25, band: 'WARNING' }])
  })

  it('only draws limits that sit near the data', () => {
    expect(visibleLimits(no2, 79.8)).toEqual([25, 50])
    expect(visibleLimits({ safeUpTo: 200, warningUpTo: 400, averaging: '1-hour mean' }, 79.8)).toEqual([])
    expect(visibleLimits(undefined, 10)).toEqual([])
  })

  it('describes the ranges in words', () => {
    expect(bandRange('SAFE', no2)).toBe('up to 25')
    expect(bandRange('WARNING', no2)).toBe('25 to 50')
    expect(bandRange('HIGH', no2)).toBe('above 50')
    expect(describeBand('WARNING', no2, 'µg/m³')).toBe('Above the safe level of 25 µg/m³, up to the high level of 50 µg/m³.')
    expect(limitDecimals({ safeUpTo: 25, warningUpTo: 37.5, averaging: '24-hour mean' })).toBe(1)
  })
})
