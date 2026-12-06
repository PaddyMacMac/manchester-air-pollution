import type { LocationStatistics, SensorSeries, TimeBucket } from '../../api/types'
import { INK } from '../../lib/colors'

/** What a point stands for, before its time, in hover details. */
export const BUCKET_PREFIX: Readonly<Record<TimeBucket, string>> = {
  RAW: '',
  HOUR: 'Hour from ',
  DAY: 'Day of ',
  WEEK: 'Week from ',
  MONTH: 'Month from ',
}

/** The dashed line for the average of all sites, in both views of the sites over time. */
export const AVERAGE_COLOR = INK.secondary

/** The sites that have readings to draw, highest average first: the order of the site list and the grid. */
export function rankedSites(locations: readonly LocationStatistics[], series: readonly SensorSeries[]): LocationStatistics[] {
  const drawn = new Set(series.map((entry) => entry.sensorId))
  return locations.filter((location) => drawn.has(location.sensorId)).sort((a, b) => b.average - a.average)
}

/** The average of every site at each time, weighted by how many readings each site has there. */
export function allSitesAverage(series: readonly SensorSeries[]): Map<string, number> {
  const totals = new Map<string, { sum: number; samples: number }>()
  for (const entry of series) {
    for (const point of entry.points) {
      const total = totals.get(point.timestamp) ?? { sum: 0, samples: 0 }
      totals.set(point.timestamp, { sum: total.sum + point.average * point.samples, samples: total.samples + point.samples })
    }
  }
  return new Map([...totals].map(([timestamp, total]) => [timestamp, total.sum / total.samples]))
}
