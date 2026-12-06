import type { Catalog } from '../dashboard/useCatalog'
import { formatDayMonth, fromUkInputValue } from '../lib/format'
import { dataSpan, type FilterSettings, locationSummary } from './settings'

/** The places, dates and guide the filters have chosen, as short phrases: one per span. */
export function FilterSummary({ settings, catalog }: { readonly settings: FilterSettings; readonly catalog: Catalog }) {
  const span = dataSpan(catalog.sensors)
  const first = (settings.from && fromUkInputValue(settings.from)) || span.first
  const last = (settings.to && fromUkInputValue(settings.to)) || span.last
  const guide = catalog.guides.find((entry) => entry.code === settings.guide)?.label
  return (
    <>
      <span>{locationSummary(settings.sensorIds, catalog.sensors)}</span>
      {first && last && (
        <span>
          {formatDayMonth(first)} – {formatDayMonth(last)}
        </span>
      )}
      {guide && <span>{guide}</span>}
    </>
  )
}
