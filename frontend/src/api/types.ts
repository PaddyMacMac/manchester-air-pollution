/** JSON shapes of the Spring Boot API. Timestamps are ISO-8601 instants. */

export type MetricCategory = 'POLLUTANT' | 'WEATHER' | 'TRAFFIC' | 'DEVICE'
export type TimeBucket = 'RAW' | 'HOUR' | 'DAY' | 'WEEK' | 'MONTH'
export type SensorStatus = 'OK' | 'CHECK_CAL' | 'FAULT'
export type ImportStatus = 'SUCCEEDED' | 'COMPLETED_WITH_ERRORS' | 'FAILED'
export type SourceType = 'FILE' | 'URL'

/** The three levels the dashboard colours green, amber and red. */
export type HealthBand = 'SAFE' | 'WARNING' | 'HIGH'

/** Values up to safeUpTo are safe, up to warningUpTo a warning, anything higher is high. */
export interface BandLimits {
  readonly safeUpTo: number
  readonly warningUpTo: number
  /** The averaging period the guide's figures are defined for, e.g. "24-hour mean". */
  readonly averaging: string
}

export interface GuideBand extends BandLimits {
  readonly metric: string
}

/** A published health guide (WHO 2021, UK DAQI) and the variables it grades. */
export interface HealthGuideView {
  readonly code: string
  readonly label: string
  readonly description: string
  readonly sourceUrl: string
  readonly bands: readonly GuideBand[]
}

export interface BandSummary {
  readonly guide: string
  readonly limits: BandLimits
  readonly safe: number
  readonly warning: number
  readonly high: number
}

export interface MetricView {
  readonly code: string
  readonly label: string
  readonly unit: string
  readonly category: MetricCategory
}

export interface SensorSummary {
  readonly sensorId: string
  readonly locationName: string
  readonly siteType: string
  readonly latitude: number | null
  readonly longitude: number | null
  readonly readingCount: number
  readonly firstReading: string | null
  readonly lastReading: string | null
}

export interface ReadingFilter {
  readonly from?: string
  readonly to?: string
  /** Empty means every sensor. */
  readonly sensorIds: readonly string[]
  readonly includeFlagged: boolean
  readonly includeZeroFilled: boolean
}

export interface Peak {
  readonly sensorId: string
  readonly locationName: string
  readonly timestamp: string
  readonly value: number
}

export interface Overview {
  readonly readingCount: number
  readonly sensorCount: number
  readonly firstReading: string | null
  readonly lastReading: string | null
  readonly flaggedReadings: number
  readonly statistics: {
    readonly metric: string
    readonly average: number | null
    readonly minimum: number | null
    readonly maximum: number | null
    readonly samples: number
    readonly zeroFilledSamples: number
    readonly peak: Peak | null
    /** Samples per health band; null when the chosen guide does not grade the variable. */
    readonly bands: BandSummary | null
  }
}

export interface SeriesValue {
  readonly timestamp: string
  readonly average: number
  readonly minimum: number
  readonly maximum: number
  readonly samples: number
}

export interface SensorSeries {
  readonly sensorId: string
  readonly locationName: string
  readonly points: readonly SeriesValue[]
}

export interface LocationStatistics {
  readonly sensorId: string
  readonly locationName: string
  readonly siteType: string
  readonly latitude: number
  readonly longitude: number
  readonly average: number
  readonly minimum: number
  readonly maximum: number
  readonly samples: number
  /** The most recent value in the filtered period: the location's current reading. */
  readonly latestValue: number
  readonly latestAt: string
}

export interface HourlyProfilePoint {
  readonly siteType: string
  readonly hourOfDay: number
  readonly average: number
  readonly samples: number
}

export interface CorrelationPoint {
  readonly sensorId: string
  readonly locationName: string
  readonly siteType: string
  readonly timestamp: string
  readonly x: number
  readonly y: number
}

export interface Correlation {
  readonly x: string
  readonly y: string
  readonly coefficient: number | null
  readonly samples: number
  readonly points: readonly CorrelationPoint[]
  readonly truncated: boolean
}

/** Keeps only the readings where one variable is at one health level, under one guide. */
export interface LevelFilter {
  readonly metric: string
  readonly guide: string
  readonly level: HealthBand
}

export interface ReadingRow {
  readonly readingId: string
  readonly sensorId: string
  readonly locationName: string
  readonly siteType: string
  readonly timestamp: string
  readonly status: SensorStatus
  /** Every metric keyed by its API code. */
  readonly values: Readonly<Record<string, number>>
  readonly zeroFilled: readonly string[]
}

export interface PageResult<T> {
  readonly items: readonly T[]
  readonly page: number
  readonly size: number
  readonly totalItems: number
  readonly totalPages: number
}

export interface RowError {
  readonly lineNumber: number
  readonly messages: readonly string[]
}

/** What every import records: its source, its status and its line counts. */
interface ImportBase {
  readonly importId: string
  readonly sourceType: SourceType
  readonly sourceName: string
  readonly requestedBy: string
  readonly status: ImportStatus
  readonly rowsRead: number
  readonly rowsInserted: number
  readonly rowsDuplicate: number
  readonly rowsRejected: number
  readonly startedAt: string
  readonly finishedAt: string
}

/** The full result of one import, as the import page shows it. */
export interface ImportReport extends ImportBase {
  readonly errors: readonly RowError[]
  readonly errorsTruncated: boolean
  readonly sensorIds: readonly string[]
  readonly firstReadingAt: string | null
  readonly lastReadingAt: string | null
}

/** One row of the import history. */
export interface ImportSummary extends ImportBase {
  readonly failureReason: string | null
}

/** An import either produced a report (some lines may be rejected) or failed outright. */
export type ImportOutcome =
  | { readonly kind: 'completed'; readonly report: ImportReport }
  | { readonly kind: 'failed'; readonly title: string; readonly detail: string; readonly sourceName: string }

export interface CurrentUser {
  readonly username: string
  readonly displayName: string
  readonly roles: readonly string[]
}

export interface TokenResponse {
  readonly accessToken: string
  readonly tokenType: string
  readonly expiresAt: string
  readonly user: CurrentUser
}
