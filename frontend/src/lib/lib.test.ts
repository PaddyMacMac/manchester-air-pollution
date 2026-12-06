import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv'
import { decimalsFor, formatMeasure, fromUkInputValue, humanise, shortLocation, toUkInputValue } from './format'
import { niceScale, timeTicks } from './scales'
import { describeCorrelation, leastSquares, niceCeiling, pearson } from './stats'

describe('parseCsv', () => {
  it('reads quoted commas, escaped quotes and CRLF line endings', () => {
    const document = parseCsv('guid,location_name\r\na,"A6 Stockport Road, Levenshulme"\r\nb,"say ""hi"""\r\n')

    expect(document.headers).toEqual(['guid', 'location_name'])
    expect(document.lines).toEqual([
      { line: 2, cells: ['a', 'A6 Stockport Road, Levenshulme'] },
      { line: 3, cells: ['b', 'say "hi"'] },
    ])
  })

  it('skips a byte-order mark and blank lines', () => {
    const document = parseCsv('﻿a,b\n\n1,2\n')

    expect(document.headers).toEqual(['a', 'b'])
    expect(document.lines).toHaveLength(1)
  })

  it('rejects an unterminated quote', () => {
    expect(() => parseCsv('a,b\n1,"open\n')).toThrow(/Unterminated/)
  })
})

describe('UK time inputs', () => {
  it('round-trips a winter (GMT) time', () => {
    expect(fromUkInputValue('2026-12-02T06:00')).toBe('2026-12-02T06:00:00.000Z')
    expect(toUkInputValue('2026-12-02T06:00:00Z')).toBe('2026-12-02T06:00')
  })

  it('round-trips a summer (BST) time', () => {
    expect(fromUkInputValue('2026-07-01T09:30')).toBe('2026-07-01T08:30:00.000Z')
    expect(toUkInputValue('2026-07-01T08:30:00Z')).toBe('2026-07-01T09:30')
  })

  it('ignores an empty input', () => {
    expect(fromUkInputValue('')).toBeUndefined()
  })
})

describe('labels', () => {
  it('shortens location names and humanises codes', () => {
    expect(shortLocation('Mancunian Way / Chester Road')).toBe('Mancunian Way')
    expect(shortLocation('Regent Road, Salford')).toBe('Regent Road')
    expect(humanise('suburban_roadside')).toBe('Suburban roadside')
  })

  it('formats measures with their units and the decimals each variable is recorded with', () => {
    expect(formatMeasure(42.049, 'µg/m³')).toBe('42.0 µg/m³')
    expect(formatMeasure(148, 'vehicles', decimalsFor('VEHICLE_COUNT'))).toBe('148 vehicles')
    expect(formatMeasure(0.49, 'mg/m³', decimalsFor('CO'))).toBe('0.49 mg/m³')
    expect(formatMeasure(85, '%')).toBe('85.0%')
    expect(formatMeasure(null, 'ppm')).toBe('—')
  })
})

describe('scales', () => {
  it('starts concentration axes at zero with round, even ticks', () => {
    expect(niceScale([21.7, 79.8])).toEqual({ domain: [0, 80], ticks: [0, 20, 40, 60, 80] })
    expect(niceScale([8.7, 26.8])).toEqual({ domain: [0, 30], ticks: [0, 10, 20, 30] })
    expect(niceScale([21.7, 79.8], 2)).toEqual({ domain: [0, 80], ticks: [0, 40, 80] })
  })

  it('hugs data that sits far from zero', () => {
    expect(niceScale([1001.6, 1021.5]).domain).toEqual([1000, 1025])
    expect(niceScale([-95, -55])).toEqual({ domain: [-100, -50], ticks: [-100, -90, -80, -70, -60, -50] })
  })

  it('puts time ticks on whole hours', () => {
    const start = Date.parse('2026-12-02T06:06:05Z')
    const end = Date.parse('2026-12-02T21:10:59Z')

    const ticks = timeTicks([start, end], 4).map((tick) => new Date(tick).toISOString().slice(11, 16))

    expect(ticks).toEqual(['12:00', '18:00'])
  })

  it('rounds axis maxima up to friendly numbers', () => {
    expect(niceCeiling(79.8)).toBe(80)
    expect(niceCeiling(412)).toBe(500)
    expect(niceCeiling(0.94)).toBe(1)
  })
})

describe('statistics', () => {
  const points = [
    { x: 1, y: 2 },
    { x: 2, y: 4 },
    { x: 3, y: 6.5 },
  ]

  it('fits a least-squares line', () => {
    const line = leastSquares(points)!

    expect(line.slope).toBeCloseTo(2.25)
    expect(line.intercept).toBeCloseTo(-0.333, 3)
  })

  it('computes and describes Pearson correlation', () => {
    expect(pearson(points)).toBeCloseTo(0.9979, 4)
    expect(describeCorrelation(0.8256)).toBe('strong positive relationship')
    expect(describeCorrelation(-0.45)).toBe('moderate negative relationship')
    expect(describeCorrelation(0.05)).toBe('no clear relationship')
    expect(describeCorrelation(null)).toBe('not enough variation to measure')
  })
})
