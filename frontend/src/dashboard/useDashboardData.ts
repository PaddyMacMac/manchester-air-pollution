import { api } from '../api'
import type {
  Correlation,
  HourlyProfilePoint,
  LocationStatistics,
  Overview,
  ReadingFilter,
  SensorSeries,
  TimeBucket,
} from '../api/types'
import { type Query, useQuery } from '../hooks/useQuery'

/** Everything the dashboard draws, for one set of filters. */
export interface DashboardData {
  readonly overview: Overview
  readonly series: readonly SensorSeries[]
  readonly locations: readonly LocationStatistics[]
  readonly hourly: readonly HourlyProfilePoint[]
  readonly correlation: Correlation
}

export interface DashboardQuery {
  readonly filter: ReadingFilter
  readonly metric: string
  readonly guide: string
  readonly bucket: TimeBucket
  readonly correlateWith: string
  /** Changes after an import, so the same filters load again. */
  readonly version: number
}

async function loadDashboard({ filter, metric, guide, bucket, correlateWith }: DashboardQuery): Promise<DashboardData> {
  const [overview, series, locations, hourly, correlation] = await Promise.all([
    api.overview(filter, metric, guide),
    api.timeSeries(filter, metric, bucket),
    api.locations(filter, metric),
    api.hourlyProfile(filter, metric),
    api.correlation(filter, correlateWith, metric),
  ])
  return { overview, series, locations, hourly, correlation }
}

/** Loads every chart for the current filters in parallel; the previous charts stay up meanwhile. */
export function useDashboardData(query: DashboardQuery): Query<DashboardData> {
  return useQuery(JSON.stringify(query), () => loadDashboard(query))
}
