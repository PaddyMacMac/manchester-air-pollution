import { useRef, useState } from 'react'
import { Button, Card } from 'react-bootstrap'
import illustration from '../assets/import-illustration.webp'
import { ErrorAlert, Loading } from '../components/Feedback'
import { Icon } from '../components/Icon'
import { FilterBar } from '../filters/FilterBar'
import { FilterPanel } from '../filters/FilterPanel'
import { FilterSummary } from '../filters/FilterSummary'
import { dataSpan, type FilterSettings, resolveBucket, toReadingFilter } from '../filters/settings'
import { findGuide, limitsFor } from '../lib/bands'
import { comparisonFor, DEFAULT_COMPARISON } from './comparison'
import { DashboardCharts } from './DashboardCharts'
import { type Catalog, findMetric } from './useCatalog'
import { DashboardGuide } from './DashboardGuide'
import { DashboardHero } from './DashboardHero'
import { useDashboardData } from './useDashboardData'

interface Props {
  readonly catalog: Catalog
  readonly settings: FilterSettings
  readonly onSettingsChange: (settings: FilterSettings) => void
  readonly dataVersion: number
  readonly onGoToImport: () => void
  readonly onGoToReadings: () => void
}

export function DashboardPage({ catalog, settings, onSettingsChange, dataVersion, onGoToImport, onGoToReadings }: Props) {
  const [chosenComparison, setChosenComparison] = useState(DEFAULT_COMPARISON)
  const filterPanel = useRef<HTMLDivElement>(null)
  const metric = findMetric(catalog.metrics, settings.metric)
  const guide = findGuide(catalog.guides, settings.guide)
  const comparison = findMetric(catalog.metrics, comparisonFor(metric.code, chosenComparison))
  const span = dataSpan(catalog.sensors)
  const bucket = resolveBucket(settings, span)
  const query = useDashboardData({
    filter: toReadingFilter(settings),
    metric: metric.code,
    guide: guide?.code ?? settings.guide,
    bucket,
    correlateWith: comparison.code,
    version: dataVersion,
  })

  if (catalog.sensors.length === 0) {
    return <NoDataYet onGoToImport={onGoToImport} />
  }
  const readings = catalog.sensors.reduce((sum, sensor) => sum + sensor.readingCount, 0)
  const toFilters = () => filterPanel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  // In the card of sites over time once the charts are there; a card of its own while they load.
  // The line under "Is the air safe?" says what it is set to.
  const filters = (embedded: boolean) => (
    <div ref={filterPanel} className="filter-anchor">
      <FilterPanel settings={settings} onChange={onSettingsChange} catalog={catalog} page="dashboard" embedded={embedded} />
    </div>
  )

  return (
    <>
      <DashboardHero readings={readings} sites={catalog.sensors.length} onBrowseReadings={onGoToReadings} onImport={onGoToImport} />
      <DashboardGuide onGoToReadings={onGoToReadings} onGoToImport={onGoToImport} />
      {!query.data && filters(false)}
      <FilterBar settings={settings} onChange={onSettingsChange} catalog={catalog} panel={filterPanel} />
      {query.status === 'error' && <ErrorAlert onRetry={query.reload}>The dashboard could not be loaded: {query.error}</ErrorAlert>}
      {query.data ? (
        <DashboardCharts
          data={query.data}
          busy={query.status === 'loading'}
          catalog={catalog}
          metric={metric}
          guide={guide}
          limits={limitsFor(guide, metric.code)}
          bucket={bucket}
          comparison={comparison}
          onComparisonChange={setChosenComparison}
          scope={
            <div className="scope-line" role="note" aria-label="What these figures are for">
              <p className="scope-summary">
                <span className="scope-metric">{metric.label}</span>
                <FilterSummary settings={settings} catalog={catalog} />
              </p>
              <Button size="sm" variant="outline-primary" className="flex-none" onClick={toFilters}>
                <Icon name="sliders2" className="me-1" />
                Change filters
              </Button>
            </div>
          }
          filters={filters(true)}
        />
      ) : (
        query.status === 'loading' && <Loading label="Loading readings…" />
      )}
    </>
  )
}

function NoDataYet({ onGoToImport }: { readonly onGoToImport: () => void }) {
  return (
    <Card className="text-center">
      <Card.Body className="py-5">
        <img className="empty-scene mb-3" src={illustration} alt="" width={900} height={669} />
        <h1 className="h4">No readings yet</h1>
        <p className="text-secondary mb-4">Import AQMesh and VivaCity readings as CSV to fill the dashboard.</p>
        <Button onClick={onGoToImport}>
          <Icon name="cloud-arrow-up" className="me-2" />
          Import data
        </Button>
      </Card.Body>
    </Card>
  )
}
