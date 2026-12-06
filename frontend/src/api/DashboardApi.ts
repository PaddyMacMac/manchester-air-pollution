import type {
  Correlation,
  CurrentUser,
  HealthGuideView,
  HourlyProfilePoint,
  ImportOutcome,
  LevelFilter,
  ImportSummary,
  LocationStatistics,
  MetricView,
  Overview,
  PageResult,
  ReadingFilter,
  ReadingRow,
  SensorSeries,
  SensorSummary,
  TimeBucket,
  TokenResponse,
} from './types'

/**
 * Everything the UI needs from a backend. Two implementations: {@link httpApi} talks to Spring Boot,
 * the demo API answers from data bundled into the page (used by `npm run build:demo` previews).
 */
export interface DashboardApi {
  login(username: string, password: string): Promise<TokenResponse>
  currentUser(): Promise<CurrentUser>
  metrics(): Promise<readonly MetricView[]>
  sensors(): Promise<readonly SensorSummary[]>
  healthGuides(): Promise<readonly HealthGuideView[]>
  overview(filter: ReadingFilter, metric: string, guide: string): Promise<Overview>
  timeSeries(filter: ReadingFilter, metric: string, bucket: TimeBucket): Promise<readonly SensorSeries[]>
  locations(filter: ReadingFilter, metric: string): Promise<readonly LocationStatistics[]>
  hourlyProfile(filter: ReadingFilter, metric: string): Promise<readonly HourlyProfilePoint[]>
  correlation(filter: ReadingFilter, x: string, y: string): Promise<Correlation>
  readings(filter: ReadingFilter, page: number, size: number, level?: LevelFilter): Promise<PageResult<ReadingRow>>
  importFile(file: File): Promise<ImportOutcome>
  importUrl(url: string): Promise<ImportOutcome>
  importHistory(limit: number): Promise<readonly ImportSummary[]>
}

/** An error answer from the API, carrying the RFC 9457 problem detail when there is one. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string

  constructor(status: number, title: string, detail: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.title = title
  }
}
