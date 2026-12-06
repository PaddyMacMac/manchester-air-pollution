import type { BandLimits, HealthBand, HealthGuideView } from '../api/types'
import { STATUS } from './colors'
import { formatFixed } from './format'

/** Lowest to highest. */
export const BANDS: readonly HealthBand[] = ['SAFE', 'WARNING', 'HIGH']

/** Bootstrap's semantic colour for each band, so badges, bars, alerts and table cells share one palette. */
export type BandVariant = 'success' | 'warning' | 'danger'

export interface BandStyle {
  readonly label: string
  /** Bootstrap icon name: a band is never shown by colour alone. */
  readonly icon: string
  readonly variant: BandVariant
  /** Mark colour on the chart surface. */
  readonly color: string
  /** Text and glyphs drawn on top of the mark colour. */
  readonly onColor: string
  /** Text on the band's light tint. */
  readonly ink: string
}

export const BAND_STYLE: Readonly<Record<HealthBand, BandStyle>> = {
  SAFE: { label: 'Safe', icon: 'check-circle-fill', variant: 'success', ...STATUS.safe },
  WARNING: { label: 'Warning', icon: 'exclamation-triangle-fill', variant: 'warning', ...STATUS.warning },
  HIGH: { label: 'High', icon: 'x-octagon-fill', variant: 'danger', ...STATUS.high },
}

/** Same rule as the backend's BandLimits.classify: a value equal to a limit belongs to the lower band. */
export function classify(value: number, limits: BandLimits): HealthBand {
  if (value <= limits.safeUpTo) {
    return 'SAFE'
  }
  return value <= limits.warningUpTo ? 'WARNING' : 'HIGH'
}

export function findGuide(guides: readonly HealthGuideView[], code: string): HealthGuideView | undefined {
  return guides.find((guide) => guide.code === code) ?? guides[0]
}

/** The guide's limits for a variable, or undefined when it has no health-based limits. */
export function limitsFor(guide: HealthGuideView | undefined, metricCode: string): BandLimits | undefined {
  const band = guide?.bands.find((entry) => entry.metric === metricCode)
  return band && { safeUpTo: band.safeUpTo, warningUpTo: band.warningUpTo, averaging: band.averaging }
}

/** Range of each band in words: "up to 25", "25 to 50", "above 50". */
export function bandRange(band: HealthBand, limits: BandLimits, decimals = 0): string {
  const safe = formatFixed(limits.safeUpTo, decimals)
  const warning = formatFixed(limits.warningUpTo, decimals)
  switch (band) {
    case 'SAFE':
      return `up to ${safe}`
    case 'WARNING':
      return `${safe} to ${warning}`
    case 'HIGH':
      return `above ${warning}`
  }
}

/** Limits that sit near the data are worth drawing; far-off ones would squash it. */
export function visibleLimits(limits: BandLimits | undefined, dataMax: number): number[] {
  if (!limits) {
    return []
  }
  return [limits.safeUpTo, limits.warningUpTo].filter((limit) => limit <= Math.max(dataMax, 0) * 1.6)
}

/** Decimals that show a limit as published: 37.5 keeps one, 25 keeps none. */
export function limitDecimals(limits: BandLimits): number {
  return [limits.safeUpTo, limits.warningUpTo].some((limit) => !Number.isInteger(limit)) ? 1 : 0
}

/** Bootstrap icon code points for the band icons, to draw them inside SVG charts. */
export const BAND_GLYPH: Readonly<Record<HealthBand, string>> = {
  SAFE: '', // check-circle-fill
  WARNING: '', // exclamation-triangle-fill
  HIGH: '', // x-octagon-fill
}

/** Single-stroke marks (check, exclamation, cross) that fit inside a small filled circle. */
export const BAND_MARK: Readonly<Record<HealthBand, string>> = {
  SAFE: '', // check-lg
  WARNING: '', // exclamation-lg
  HIGH: '', // x-lg
}

/** What a band means for one value, in words. */
export function describeBand(band: HealthBand, limits: BandLimits, unit: string): string {
  const decimals = limitDecimals(limits)
  const safe = `${formatFixed(limits.safeUpTo, decimals)} ${unit}`
  const high = `${formatFixed(limits.warningUpTo, decimals)} ${unit}`
  switch (band) {
    case 'SAFE':
      return `At or below the safe level of ${safe}.`
    case 'WARNING':
      return `Above the safe level of ${safe}, up to the high level of ${high}.`
    case 'HIGH':
      return `Above the high level of ${high}.`
  }
}

export interface BandSpan {
  readonly band: HealthBand
  readonly from: number
  readonly to: number
}

/** The part of each band that falls inside an axis domain, lowest first; bands outside it are left out. */
export function bandSpans(limits: BandLimits, [min, max]: readonly [number, number]): BandSpan[] {
  const spans: BandSpan[] = [
    { band: 'SAFE', from: Number.NEGATIVE_INFINITY, to: limits.safeUpTo },
    { band: 'WARNING', from: limits.safeUpTo, to: limits.warningUpTo },
    { band: 'HIGH', from: limits.warningUpTo, to: Number.POSITIVE_INFINITY },
  ]
  return spans
    .map((span) => ({ ...span, from: Math.max(span.from, min), to: Math.min(span.to, max) }))
    .filter((span) => span.to > span.from)
}

/** Limits strictly inside a domain, each with the band that starts there (drawn as a dashed line). */
export function limitLines(limits: BandLimits, [min, max]: readonly [number, number]): Array<{ value: number; band: HealthBand }> {
  return [
    { value: limits.safeUpTo, band: 'WARNING' as const },
    { value: limits.warningUpTo, band: 'HIGH' as const },
  ].filter((line) => line.value > min && line.value < max)
}

/** How many of the values fall in each band. */
export function countBands(bands: readonly HealthBand[]): Readonly<Record<HealthBand, number>> {
  return bands.reduce<Record<HealthBand, number>>((counts, band) => ({ ...counts, [band]: counts[band] + 1 }), {
    SAFE: 0,
    WARNING: 0,
    HIGH: 0,
  })
}
