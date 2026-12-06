import { ApiError, type DashboardApi } from '../DashboardApi'
import { METRICS } from './catalog'
import { DemoStore } from './demoStore'
import { HEALTH_GUIDES } from './healthGuides'
import monthOfReadings from './month-readings.csv?raw'
import { endingToday } from './today'

export const DEMO_USERNAME = 'demo'
export const DEMO_PASSWORD = 'demo'
const DEMO_USER = { username: DEMO_USERNAME, displayName: 'Demo analyst', roles: ['ANALYST'] }
const SAMPLE_FILE = 'aqmesh_vivacity_manchester_sample_month.csv'
/** Long enough to show loading states, short enough not to annoy. */
const LATENCY_MS = 120

const later = <T>(value: () => T): Promise<T> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(value())
      } catch (error) {
        reject(error)
      }
    }, LATENCY_MS)
  })

/**
 * The dashboard API answered in the browser from a bundled month of readings, moved so that it
 * always ends today. Imports go to memory and disappear on reload. Sign in with demo / demo.
 */
export function createDemoApi(store = new DemoStore(), now = Date.now()): DashboardApi {
  store.importCsv(endingToday(monthOfReadings, now), SAMPLE_FILE, 'FILE', 'system')

  const importText = (text: string, name: string, type: 'FILE' | 'URL') => {
    const result = store.importCsv(text, name, type, DEMO_USERNAME)
    return typeof result === 'string'
      ? ({ kind: 'failed', title: 'Import failed', detail: result, sourceName: name } as const)
      : ({ kind: 'completed', report: result } as const)
  }

  return {
    login: (username, password) =>
      later(() => {
        if (username !== DEMO_USERNAME || password !== DEMO_PASSWORD) {
          throw new ApiError(401, 'Login failed', 'Incorrect username or password.')
        }
        return {
          accessToken: 'demo-token',
          tokenType: 'Bearer',
          expiresAt: new Date(Date.now() + 8 * 3_600_000).toISOString(),
          user: DEMO_USER,
        }
      }),
    currentUser: () => later(() => DEMO_USER),
    metrics: () => later(() => METRICS),
    sensors: () => later(() => store.sensors()),
    healthGuides: () => later(() => HEALTH_GUIDES),
    overview: (filter, metric, guide) => later(() => store.overview(filter, metric, guide)),
    timeSeries: (filter, metric, bucket) => later(() => store.timeSeries(filter, metric, bucket)),
    locations: (filter, metric) => later(() => store.locations(filter, metric)),
    hourlyProfile: (filter, metric) => later(() => store.hourlyProfile(filter, metric)),
    correlation: (filter, x, y) =>
      later(() => {
        if (x === y) throw new ApiError(400, 'Invalid request', 'Choose two different variables to correlate.')
        return store.correlation(filter, x, y)
      }),
    readings: (filter, page, size, level) => later(() => store.readingsPage(filter, page, size, level)),
    importFile: async (file) => importText(await file.text(), file.name, 'FILE'),
    importUrl: async (url) => {
      try {
        const response = await fetch(url)
        if (!response.ok) {
          throw new Error(`The server returned HTTP ${response.status} for ${url}.`)
        }
        return importText(await response.text(), url, 'URL')
      } catch (error) {
        const reason = error instanceof TypeError ? `Could not download ${url} from this preview.` : (error as Error).message
        return { kind: 'failed', title: 'Import failed', detail: store.recordFailure(url, 'URL', DEMO_USERNAME, reason), sourceName: url }
      }
    },
    importHistory: (limit) => later(() => store.recentImports(limit)),
  }
}
