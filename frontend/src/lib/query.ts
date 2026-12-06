import type { ReadingFilter } from '../api/types'

/** Query string for the dashboard endpoints; sensors repeat as sensorIds=A&sensorIds=B. */
export function filterParams(filter: ReadingFilter, extra: Record<string, string | number> = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (filter.from) params.set('from', filter.from)
  if (filter.to) params.set('to', filter.to)
  filter.sensorIds.forEach((sensorId) => params.append('sensorIds', sensorId))
  params.set('includeFlagged', String(filter.includeFlagged))
  params.set('includeZeroFilled', String(filter.includeZeroFilled))
  Object.entries(extra).forEach(([name, value]) => params.set(name, String(value)))
  return params
}
