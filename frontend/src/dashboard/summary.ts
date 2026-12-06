import type { BandLimits, HealthBand, LocationStatistics, MetricView, Overview } from '../api/types'
import { classify } from '../lib/bands'
import {
  calendarDays,
  decimalsFor,
  formatDate,
  formatDayMonth,
  formatMeasure,
  formatNumber,
  formatTime,
  formatYear,
  shortLocation,
} from '../lib/format'

/** What the summary is worked out from. */
export interface SummaryInput {
  readonly overview: Overview
  readonly metric: MetricView
  readonly limits: BandLimits | undefined
  readonly locations: readonly LocationStatistics[]
}

/** What the card says, as data. */
export type Verdict =
  | { readonly kind: 'no-readings' }
  | { readonly kind: 'graded'; readonly band: HealthBand; readonly average: number; readonly limits: BandLimits }
  | { readonly kind: 'ungraded'; readonly average: number }

export function verdict(overview: Overview, limits: BandLimits | undefined): Verdict {
  const average = overview.statistics.average
  if (average == null) {
    return { kind: 'no-readings' }
  }
  return limits ? { kind: 'graded', band: classify(average, limits), average, limits } : { kind: 'ungraded', average }
}

/** One figure with its label; the note is a health level or a data-quality check. */
export interface TileData {
  readonly key: string
  readonly icon: string
  readonly label: string
  readonly value: string
  readonly detail: string
  readonly note?: { readonly kind: 'band'; readonly band: HealthBand } | { readonly kind: 'check' }
}

function coverage({ firstReading, lastReading }: Overview): Pick<TileData, 'value' | 'detail'> {
  if (!firstReading || !lastReading) {
    return { value: '—', detail: 'no readings' }
  }
  if (formatDate(firstReading) === formatDate(lastReading)) {
    return { value: `${formatTime(firstReading)}–${formatTime(lastReading)}`, detail: formatDate(firstReading) }
  }
  const days = `${calendarDays(firstReading, lastReading)} days`
  return formatYear(firstReading) === formatYear(lastReading)
    ? { value: `${formatDayMonth(firstReading)}–${formatDayMonth(lastReading)}`, detail: `${formatYear(lastReading)} · ${days}` }
    : { value: `${formatDate(firstReading)}–${formatDate(lastReading)}`, detail: days }
}

/** Where and when the peak was: the time alone within one day, the date as well across several. */
function peakWhere({ firstReading, lastReading }: Overview, peak: { readonly locationName: string; readonly timestamp: string }): string {
  const oneDay = firstReading && lastReading && formatDate(firstReading) === formatDate(lastReading)
  const when = oneDay ? formatTime(peak.timestamp) : `${formatTime(peak.timestamp)} on ${formatDayMonth(peak.timestamp)}`
  return `${shortLocation(peak.locationName)} at ${when}`
}

export function summaryTiles({ overview, metric, limits, locations }: SummaryInput): readonly TileData[] {
  const { statistics } = overview
  const decimals = decimalsFor(metric.code)
  const peakBand = limits && statistics.peak ? classify(statistics.peak.value, limits) : undefined
  const locationBands = limits ? locations.map((location) => classify(location.average, limits)) : undefined
  const overSafe = locationBands?.filter((band) => band !== 'SAFE').length
  const check = { kind: 'check' } as const

  return [
    {
      key: 'readings',
      icon: 'database',
      label: 'Readings',
      value: formatNumber(overview.readingCount, 0),
      detail: `from ${overview.sensorCount} ${overview.sensorCount === 1 ? 'location' : 'locations'}`,
    },
    { key: 'span', icon: 'calendar-range', label: 'Time covered (UK)', ...coverage(overview) },
    {
      key: 'peak',
      icon: 'graph-up-arrow',
      label: `Highest ${metric.label}`,
      value: formatMeasure(statistics.peak?.value, metric.unit, decimals),
      detail: statistics.peak ? peakWhere(overview, statistics.peak) : 'no readings',
      note: peakBand && { kind: 'band', band: peakBand },
    },
    {
      key: 'locations',
      icon: 'pin-map',
      label: 'Locations above safe',
      value: overSafe === undefined ? '—' : `${overSafe} of ${locations.length}`,
      detail: overSafe === undefined ? 'no health levels for this variable' : 'average above the safe level',
      note: overSafe ? { kind: 'band', band: locationBands?.includes('HIGH') ? 'HIGH' : 'WARNING' } : undefined,
    },
    {
      key: 'flagged',
      icon: 'wrench-adjustable',
      label: 'Calibration checks',
      value: formatNumber(overview.flaggedReadings, 0),
      detail: 'readings marked CHECK_CAL',
      note: overview.flaggedReadings > 0 ? check : undefined,
    },
    {
      key: 'zero-filled',
      icon: '0-circle',
      label: 'Zero-filled values',
      value: formatNumber(statistics.zeroFilledSamples, 0),
      detail: `${metric.label} placeholders stored as 0.0`,
      note: statistics.zeroFilledSamples > 0 ? check : undefined,
    },
  ]
}
