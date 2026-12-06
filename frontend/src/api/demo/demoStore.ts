import { parseCsv } from '../../lib/csv'
import { UK_TIME_ZONE, fromUkInputValue } from '../../lib/format'
import { pearson, round } from '../../lib/stats'
import type {
  Correlation,
  HourlyProfilePoint,
  ImportReport,
  ImportSummary,
  LevelFilter,
  LocationStatistics,
  Overview,
  PageResult,
  ReadingFilter,
  ReadingRow,
  SensorSeries,
  SensorSummary,
  SourceType,
  TimeBucket,
} from '../types'
import { classify, limitsFor } from '../../lib/bands'
import { ApiError } from '../DashboardApi'
import { bandCounts, HEALTH_GUIDES } from './healthGuides'
import { type DemoReading, mapLine, missingColumns, screen } from './readingRules'

const MAX_REPORTED_ERRORS = 200
/** The scatter plots an even sample of at most this many readings, like the backend. */
const CORRELATION_POINT_LIMIT = 1_000

/** In-memory equivalent of the PostgreSQL tables and dashboard queries, for demo builds. */
export class DemoStore {
  private readonly readings = new Map<string, DemoReading>()
  private readonly slots = new Set<string>()
  private readonly history: ImportSummary[] = []

  importCsv(text: string, sourceName: string, sourceType: SourceType, requestedBy: string): ImportReport | string {
    const startedAt = new Date().toISOString()
    let document
    try {
      document = parseCsv(text)
    } catch (error) {
      return this.fail(sourceName, sourceType, requestedBy, startedAt, `The file is not valid CSV: ${(error as Error).message}`)
    }
    const missing = missingColumns(document.headers)
    if (missing.length > 0) {
      return this.fail(sourceName, sourceType, requestedBy, startedAt, `The file is missing required columns: ${missing.join(', ')}.`)
    }
    if (document.lines.length === 0) {
      return this.fail(sourceName, sourceType, requestedBy, startedAt, 'The file has a header row but no data rows.')
    }
    const results = screen(document.lines.map((line) => mapLine(document.headers, line)))
    const accepted = results.flatMap((result) => (result.kind === 'accepted' ? [result.reading] : []))
    const rejected = results.flatMap((result) => (result.kind === 'rejected' ? [result] : []))
    const inserted = accepted.filter((reading) => this.insert(reading))
    const timestamps = accepted.map((reading) => reading.timestamp)
    const report: ImportReport = {
      importId: crypto.randomUUID(),
      sourceType,
      sourceName,
      requestedBy,
      status: rejected.length === 0 ? 'SUCCEEDED' : 'COMPLETED_WITH_ERRORS',
      rowsRead: results.length,
      rowsInserted: inserted.length,
      rowsDuplicate: accepted.length - inserted.length,
      rowsRejected: rejected.length,
      errors: rejected.slice(0, MAX_REPORTED_ERRORS).map((row) => ({ lineNumber: row.line, messages: row.errors })),
      errorsTruncated: rejected.length > MAX_REPORTED_ERRORS,
      sensorIds: [...new Set(accepted.map((reading) => reading.sensorId))].sort(),
      firstReadingAt: timestamps.length ? new Date(Math.min(...timestamps)).toISOString() : null,
      lastReadingAt: timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null,
      startedAt,
      finishedAt: new Date().toISOString(),
    }
    this.history.unshift({ ...report, failureReason: null })
    return report
  }

  recordFailure(sourceName: string, sourceType: SourceType, requestedBy: string, reason: string): string {
    return this.fail(sourceName, sourceType, requestedBy, new Date().toISOString(), reason)
  }

  recentImports(limit: number): ImportSummary[] {
    return this.history.slice(0, Math.min(Math.max(limit, 1), 100))
  }

  sensors(): SensorSummary[] {
    return groupBy([...this.readings.values()], (reading) => reading.sensorId)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([sensorId, readings]) => {
        const times = readings.map((reading) => reading.timestamp)
        return {
          sensorId,
          locationName: readings[0].locationName,
          siteType: readings[0].siteType,
          latitude: round(average(readings.map((reading) => reading.latitude)), 6),
          longitude: round(average(readings.map((reading) => reading.longitude)), 6),
          readingCount: readings.length,
          firstReading: new Date(Math.min(...times)).toISOString(),
          lastReading: new Date(Math.max(...times)).toISOString(),
        }
      })
  }

  overview(filter: ReadingFilter, metric: string, guide: string): Overview {
    const readings = this.select(filter)
    const samples = this.samples(readings, filter, metric)
    const values = samples.map((sample) => sample.value)
    const peak = [...samples].sort((a, b) => b.value - a.value || a.reading.timestamp - b.reading.timestamp)[0]
    const times = readings.map((reading) => reading.timestamp)
    return {
      readingCount: readings.length,
      sensorCount: new Set(readings.map((reading) => reading.sensorId)).size,
      firstReading: times.length ? new Date(Math.min(...times)).toISOString() : null,
      lastReading: times.length ? new Date(Math.max(...times)).toISOString() : null,
      flaggedReadings: readings.filter((reading) => reading.status !== 'OK').length,
      statistics: {
        metric,
        average: values.length ? round(average(values), 3) : null,
        minimum: values.length ? Math.min(...values) : null,
        maximum: values.length ? Math.max(...values) : null,
        samples: values.length,
        zeroFilledSamples: samples.filter((sample) => sample.reading.zeroFilled.has(metric)).length,
        peak: peak
          ? {
              sensorId: peak.reading.sensorId,
              locationName: peak.reading.locationName,
              timestamp: new Date(peak.reading.timestamp).toISOString(),
              value: peak.value,
            }
          : null,
        bands: bandCounts(guide, metric, values),
      },
    }
  }

  timeSeries(filter: ReadingFilter, metric: string, bucket: TimeBucket): SensorSeries[] {
    const samples = this.samples(this.select(filter), filter, metric)
    return groupBy(samples, (sample) => sample.reading.sensorId)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([sensorId, sensorSamples]) => ({
        sensorId,
        locationName: sensorSamples[0].reading.locationName,
        points: groupBy(sensorSamples, (sample) => String(bucketStart(sample.reading.timestamp, bucket)))
          .map(([start, bucketSamples]) => {
            const values = bucketSamples.map((sample) => sample.value)
            return {
              timestamp: new Date(Number(start)).toISOString(),
              average: round(average(values), 3),
              minimum: Math.min(...values),
              maximum: Math.max(...values),
              samples: values.length,
            }
          })
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
      }))
  }

  locations(filter: ReadingFilter, metric: string): LocationStatistics[] {
    const samples = this.samples(this.select(filter), filter, metric)
    return groupBy(samples, (sample) => sample.reading.sensorId)
      .map(([sensorId, sensorSamples]) => {
        const values = sensorSamples.map((sample) => sample.value)
        const first = sensorSamples[0].reading
        const latest = sensorSamples.reduce((newest, sample) => (sample.reading.timestamp > newest.reading.timestamp ? sample : newest))
        return {
          sensorId,
          locationName: first.locationName,
          siteType: first.siteType,
          latitude: round(average(sensorSamples.map((sample) => sample.reading.latitude)), 6),
          longitude: round(average(sensorSamples.map((sample) => sample.reading.longitude)), 6),
          average: round(average(values), 3),
          minimum: Math.min(...values),
          maximum: Math.max(...values),
          samples: values.length,
          latestValue: latest.value,
          latestAt: new Date(latest.reading.timestamp).toISOString(),
        }
      })
      .sort((a, b) => b.average - a.average || a.sensorId.localeCompare(b.sensorId))
  }

  hourlyProfile(filter: ReadingFilter, metric: string): HourlyProfilePoint[] {
    const samples = this.samples(this.select(filter), filter, metric)
    return groupBy(samples, (sample) => `${sample.reading.siteType}|${ukHour(sample.reading.timestamp)}`)
      .map(([key, group]) => {
        const [siteType, hour] = key.split('|')
        return {
          siteType,
          hourOfDay: Number(hour),
          average: round(average(group.map((sample) => sample.value)), 3),
          samples: group.length,
        }
      })
      .sort((a, b) => a.siteType.localeCompare(b.siteType) || a.hourOfDay - b.hourOfDay)
  }

  correlation(filter: ReadingFilter, x: string, y: string): Correlation {
    const readings = this.select(filter)
    const pairs = readings
      .filter((reading) => this.included(reading, filter, x) && this.included(reading, filter, y))
      .sort((a, b) => a.timestamp - b.timestamp || a.sensorId.localeCompare(b.sensorId))
    const coefficient = pearson(pairs.map((reading) => ({ x: reading.values[x], y: reading.values[y] })))
    // Every n-th reading, n chosen to stay within the limit: an even spread over the period.
    const step = Math.max(1, Math.ceil(pairs.length / CORRELATION_POINT_LIMIT))
    const sample = pairs.filter((_, index) => index % step === 0)
    return {
      x,
      y,
      coefficient: coefficient === null ? null : round(coefficient, 4),
      samples: pairs.length,
      truncated: sample.length < pairs.length,
      points: sample.map((reading) => ({
        sensorId: reading.sensorId,
        locationName: reading.locationName,
        siteType: reading.siteType,
        timestamp: new Date(reading.timestamp).toISOString(),
        x: reading.values[x],
        y: reading.values[y],
      })),
    }
  }

  readingsPage(filter: ReadingFilter, page: number, size: number, level?: LevelFilter): PageResult<ReadingRow> {
    const atLevel = level ? this.levelTest(filter, level) : () => true
    const readings = this.select(filter)
      .filter(atLevel)
      .sort((a, b) => b.timestamp - a.timestamp || a.sensorId.localeCompare(b.sensorId))
    return {
      items: readings.slice(page * size, page * size + size).map((reading) => ({
        readingId: reading.readingId,
        sensorId: reading.sensorId,
        locationName: reading.locationName,
        siteType: reading.siteType,
        timestamp: new Date(reading.timestamp).toISOString(),
        status: reading.status,
        values: reading.values,
        zeroFilled: [...reading.zeroFilled],
      })),
      page,
      size,
      totalItems: readings.length,
      totalPages: Math.ceil(readings.length / size),
    }
  }

  /** Same rule as the readings endpoint: the value must be there, counted, and inside the level's range. */
  private levelTest(filter: ReadingFilter, { metric, guide, level }: LevelFilter): (reading: DemoReading) => boolean {
    const limits = limitsFor(HEALTH_GUIDES.find((entry) => entry.code === guide), metric)
    if (!limits) {
      throw new ApiError(400, 'Invalid request', `The ${guide} guide has no health levels for ${metric}.`)
    }
    return (reading) => this.included(reading, filter, metric) && classify(reading.values[metric], limits) === level
  }

  private insert(reading: DemoReading): boolean {
    const slot = `${reading.sensorId}|${reading.timestamp}`
    if (this.readings.has(reading.readingId) || this.slots.has(slot)) {
      return false
    }
    this.readings.set(reading.readingId, reading)
    this.slots.add(slot)
    return true
  }

  private fail(sourceName: string, sourceType: SourceType, requestedBy: string, startedAt: string, reason: string): string {
    this.history.unshift({
      importId: crypto.randomUUID(),
      sourceType,
      sourceName,
      requestedBy,
      status: 'FAILED',
      rowsRead: 0,
      rowsInserted: 0,
      rowsDuplicate: 0,
      rowsRejected: 0,
      failureReason: reason,
      startedAt,
      finishedAt: new Date().toISOString(),
    })
    return reason
  }

  private select(filter: ReadingFilter): DemoReading[] {
    const from = filter.from ? Date.parse(filter.from) : Number.NEGATIVE_INFINITY
    const to = filter.to ? Date.parse(filter.to) : Number.POSITIVE_INFINITY
    const sensors = new Set(filter.sensorIds)
    return [...this.readings.values()].filter(
      (reading) =>
        reading.timestamp >= from &&
        reading.timestamp <= to &&
        (sensors.size === 0 || sensors.has(reading.sensorId)) &&
        (filter.includeFlagged || reading.status === 'OK'),
    )
  }

  private included(reading: DemoReading, filter: ReadingFilter, metric: string): boolean {
    return reading.values[metric] !== undefined && (filter.includeZeroFilled || !reading.zeroFilled.has(metric))
  }

  private samples(readings: DemoReading[], filter: ReadingFilter, metric: string) {
    return readings
      .filter((reading) => this.included(reading, filter, metric))
      .map((reading) => ({ reading, value: reading.values[metric] }))
  }
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Array<[string, T[]]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(key(item))
    if (group) group.push(item)
    else groups.set(key(item), [item])
  }
  return [...groups.entries()]
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

const ukParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: UK_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
})

function partsOf(timestamp: number): Record<string, string> {
  return Object.fromEntries(ukParts.formatToParts(new Date(timestamp)).map((part) => [part.type, part.value]))
}

function ukHour(timestamp: number): number {
  return Number(partsOf(timestamp).hour)
}

/** Start of the UK-time bucket containing the timestamp, as epoch milliseconds. */
function bucketStart(timestamp: number, bucket: TimeBucket): number {
  if (bucket === 'RAW') return timestamp
  const parts = partsOf(timestamp)
  const date = `${parts.year}-${parts.month}-${parts.day}`
  switch (bucket) {
    case 'HOUR':
      return Date.parse(fromUkInputValue(`${date}T${parts.hour}:00`) ?? '')
    case 'DAY':
      return Date.parse(fromUkInputValue(`${date}T00:00`) ?? '')
    case 'WEEK': {
      const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday)
      const monday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) - weekday))
      return Date.parse(fromUkInputValue(`${monday.toISOString().slice(0, 10)}T00:00`) ?? '')
    }
    case 'MONTH':
      return Date.parse(fromUkInputValue(`${parts.year}-${parts.month}-01T00:00`) ?? '')
  }
}
