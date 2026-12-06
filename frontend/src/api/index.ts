import type { DashboardApi } from './DashboardApi'
import { createDemoApi } from './demo/demoApi'
import { httpApi } from './httpApi'

/** True in `vite --mode demo` builds: the page runs on bundled data with no backend. */
export const DEMO_MODE = import.meta.env.MODE === 'demo'

/**
 * The API the app uses. `DEMO_MODE` is a constant in every build, so production bundles leave out
 * the in-browser implementation and its sample data. It is imported directly rather than lazily, so
 * the demo build can be one plain script, which also runs when its index.html is opened from disk.
 */
export const api: DashboardApi = DEMO_MODE ? createDemoApi() : httpApi

export { ApiError } from './DashboardApi'
export type { DashboardApi } from './DashboardApi'
