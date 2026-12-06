import type { BandLimits, HealthBand, HourlyProfilePoint, LocationStatistics } from '../api/types'
import { classify } from '../lib/bands'

/**
 * The figures behind the dashboard's infographics, worked out from data the dashboard already loads.
 * Pure functions: the components only draw what these return.
 */

/** One hour of the day, averaged over every site type, weighted by how many readings each had. */
export interface HourAverage {
  readonly hour: number
  readonly average: number
  readonly band: HealthBand | undefined
}

export interface DailyRhythm {
  readonly hours: readonly HourAverage[]
  readonly worst: HourAverage
  readonly cleanest: HourAverage
}

/** The day's shape across all sites: every hour's average, and the worst and cleanest hours. */
export function dailyRhythm(points: readonly HourlyProfilePoint[], limits: BandLimits | undefined): DailyRhythm | undefined {
  const totals = new Map<number, { sum: number; samples: number }>()
  for (const point of points) {
    if (point.samples <= 0) continue
    const total = totals.get(point.hourOfDay) ?? { sum: 0, samples: 0 }
    totals.set(point.hourOfDay, { sum: total.sum + point.average * point.samples, samples: total.samples + point.samples })
  }
  const hours = [...totals.entries()]
    .sort(([a], [b]) => a - b)
    .map(([hour, { sum, samples }]): HourAverage => {
      const average = sum / samples
      return { hour, average, band: limits && classify(average, limits) }
    })
  if (hours.length === 0) {
    return undefined
  }
  const worst = hours.reduce((best, hour) => (hour.average > best.average ? hour : best))
  const cleanest = hours.reduce((best, hour) => (hour.average < best.average ? hour : best))
  return { hours, worst, cleanest }
}

export interface LocationRange {
  readonly highest: LocationStatistics
  readonly lowest: LocationStatistics
  /** How many times higher the highest average is than the lowest; undefined when the lowest is zero. */
  readonly ratio: number | undefined
}

/** The most and least polluted locations by their average over the period. */
export function locationRange(locations: readonly LocationStatistics[]): LocationRange | undefined {
  if (locations.length === 0) {
    return undefined
  }
  const highest = locations.reduce((best, location) => (location.average > best.average ? location : best))
  const lowest = locations.reduce((best, location) => (location.average < best.average ? location : best))
  return { highest, lowest, ratio: lowest.average > 0 ? highest.average / lowest.average : undefined }
}

export interface GaugeScale {
  /** The scale runs from zero to here: past the high limit and the largest marker, rounded up. */
  readonly max: number
  /** Where each zone ends, as a share of the scale (0–1). */
  readonly safeEnd: number
  readonly warningEnd: number
}

/** A linear scale for the safe / warning / high zones that leaves room for every value to be marked. */
export function gaugeScale(limits: BandLimits, values: readonly number[]): GaugeScale {
  const largest = Math.max(limits.warningUpTo * 1.4, ...values.map((value) => value * 1.08))
  const max = niceCeiling(largest)
  return { max, safeEnd: limits.safeUpTo / max, warningEnd: limits.warningUpTo / max }
}

/** Share of the scale for a value, kept inside the scale. */
export function gaugePosition(value: number, scale: GaugeScale): number {
  return Math.min(1, Math.max(0, value / scale.max))
}

/** 1, 2, 2.5 or 5 times a power of ten, at or above the value: round scale ends. */
export function niceCeiling(value: number): number {
  if (value <= 0) {
    return 1
  }
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= value) ?? 10
  return step * power
}

