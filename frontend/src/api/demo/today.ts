const DAY_MS = 86_400_000

/** An instant in UTC as the sample CSV writes it, e.g. 2026-11-03T00:02:02Z. */
const INSTANT = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\b/g

/**
 * Moves every timestamp in the sample CSV by the same whole number of days, so that the newest
 * reading falls in the 24 hours before `now` and the dashboard always shows recent data. Times of
 * day stay as they are, so the rush hours and the daily rhythm keep their place.
 */
export function endingToday(csv: string, now: number): string {
  const instants = csv.match(INSTANT)
  if (!instants) {
    return csv
  }
  const latest = Math.max(...instants.map((instant) => Date.parse(instant)))
  const days = Math.floor((now - latest) / DAY_MS)
  if (days === 0) {
    return csv
  }
  return csv.replace(INSTANT, (instant) => new Date(Date.parse(instant) + days * DAY_MS).toISOString().replace('.000Z', 'Z'))
}
