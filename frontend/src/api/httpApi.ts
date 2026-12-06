import { filterParams } from '../lib/query'
import { ApiError, type DashboardApi } from './DashboardApi'
import { currentSession, expireSession } from './session'
import type { ImportOutcome, ImportReport } from './types'

const UNPROCESSABLE_CONTENT = 422

interface ProblemDetail {
  readonly title?: string
  readonly detail?: string
  readonly sourceName?: string
}

async function readProblem(response: Response): Promise<ProblemDetail> {
  try {
    return (await response.json()) as ProblemDetail
  } catch {
    return {}
  }
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  const session = currentSession()
  if (session) {
    headers.set('Authorization', `Bearer ${session.token}`)
  }
  const response = await fetch(path, { ...init, headers })
  if (response.status === 401 && session) {
    expireSession()
  }
  return response
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await send(path, init)
  if (!response.ok) {
    const problem = await readProblem(response)
    throw new ApiError(response.status, problem.title ?? response.statusText, problem.detail ?? `Request failed (${response.status})`)
  }
  return (await response.json()) as T
}

async function importRequest(path: string, init: RequestInit, sourceName: string): Promise<ImportOutcome> {
  const response = await send(path, { ...init, method: 'POST' })
  if (response.ok) {
    return { kind: 'completed', report: (await response.json()) as ImportReport }
  }
  const problem = await readProblem(response)
  if (response.status === UNPROCESSABLE_CONTENT) {
    return {
      kind: 'failed',
      title: problem.title ?? 'Import failed',
      detail: problem.detail ?? 'The file could not be imported.',
      sourceName: problem.sourceName ?? sourceName,
    }
  }
  throw new ApiError(response.status, problem.title ?? response.statusText, problem.detail ?? 'The import request failed.')
}

/** Talks to the Spring Boot API on the same origin (the Vite dev server proxies /api). */
export const httpApi: DashboardApi = {
  login: (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
  currentUser: () => request('/api/auth/me'),
  metrics: () => request('/api/metrics'),
  sensors: () => request('/api/sensors'),
  healthGuides: () => request('/api/health-guides'),
  overview: (filter, metric, guide) => request(`/api/dashboard/overview?${filterParams(filter, { metric, guide })}`),
  timeSeries: (filter, metric, bucket) => request(`/api/dashboard/time-series?${filterParams(filter, { metric, bucket })}`),
  locations: (filter, metric) => request(`/api/dashboard/locations?${filterParams(filter, { metric })}`),
  hourlyProfile: (filter, metric) => request(`/api/dashboard/hourly-profile?${filterParams(filter, { metric })}`),
  correlation: (filter, x, y) => request(`/api/dashboard/correlation?${filterParams(filter, { x, y })}`),
  readings: (filter, page, size, level) => request(`/api/readings?${filterParams(filter, { page, size, ...level })}`),
  importFile: (file) => {
    const body = new FormData()
    body.append('file', file)
    return importRequest('/api/imports/file', { body }, file.name)
  },
  importUrl: (url) =>
    importRequest('/api/imports/url', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }, url),
  importHistory: (limit) => request(`/api/imports?limit=${limit}`),
}
