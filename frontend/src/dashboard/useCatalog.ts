import { api } from '../api'
import type { HealthGuideView, MetricView, SensorSummary } from '../api/types'
import { type Query, useQuery } from '../hooks/useQuery'

/** What the filter row offers: variables, sensors and health guides. */
export interface Catalog {
  readonly metrics: readonly MetricView[]
  readonly sensors: readonly SensorSummary[]
  readonly guides: readonly HealthGuideView[]
}

/** The variable with this code; unknown codes fall back to the first variable, so a stale setting never breaks a page. */
export function findMetric(metrics: readonly MetricView[], code: string): MetricView {
  return metrics.find((metric) => metric.code === code) ?? metrics[0] ?? { code, label: code, unit: '', category: 'POLLUTANT' }
}

async function loadCatalog(): Promise<Catalog> {
  const [metrics, sensors, guides] = await Promise.all([api.metrics(), api.sensors(), api.healthGuides()])
  return { metrics, sensors, guides }
}

/** Loaded once, and again after an import (a new `version`) may have added sensors. */
export function useCatalog(version: number): Query<Catalog> {
  return useQuery(String(version), loadCatalog)
}
