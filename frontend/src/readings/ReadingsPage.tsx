import { useState } from 'react'
import { Button, ButtonGroup, Card } from 'react-bootstrap'
import { api } from '../api'
import type { LevelFilter } from '../api/types'
import { ErrorAlert } from '../components/Feedback'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'
import { type Catalog, findMetric } from '../dashboard/useCatalog'
import { FilterPanel } from '../filters/FilterPanel'
import { type FilterSettings, toReadingFilter } from '../filters/settings'
import { useQuery } from '../hooks/useQuery'
import { BAND_STYLE, findGuide, limitsFor } from '../lib/bands'
import { downloadText } from '../lib/download'
import { formatNumber } from '../lib/format'
import { readingColumns } from './columns'
import { readingsCsv, readingsFileName } from './readingsCsv'
import { ReadingsLegend, ReadingsTable } from './ReadingsTable'

interface Props {
  readonly catalog: Catalog
  readonly settings: FilterSettings
  readonly onSettingsChange: (settings: FilterSettings) => void
  readonly dataVersion: number
}

const PAGE_SIZE = 25

/** Every stored reading, newest first, with the same search and filters as the dashboard. */
export function ReadingsPage({ catalog, settings, onSettingsChange, dataVersion }: Props) {
  const filter = toReadingFilter(settings)
  const guide = findGuide(catalog.guides, settings.guide)
  const metric = findMetric(catalog.metrics, settings.metric)
  const graded = guide !== undefined && limitsFor(guide, metric.code) !== undefined
  const level: LevelFilter | undefined =
    graded && settings.level !== 'ANY' ? { metric: metric.code, guide: guide.code, level: settings.level } : undefined

  // A page number belongs to one search: changing the filters starts again at the newest readings.
  const scope = JSON.stringify({ filter, level, dataVersion })
  const [paging, setPaging] = useState({ scope, page: 0 })
  const page = paging.scope === scope ? paging.page : 0
  const query = useQuery(`${scope}|${page}`, () => api.readings(filter, page, PAGE_SIZE, level))
  const result = query.data
  const columns = readingColumns(catalog.metrics, metric.code)

  return (
    <>
      <PageHeader icon="clipboard-data" title="Readings" lead="One row per reading, newest first. Times are UK time." />
      <FilterPanel settings={settings} onChange={onSettingsChange} catalog={catalog} page="readings" />
      {query.status === 'error' && <ErrorAlert onRetry={query.reload}>The readings could not be loaded: {query.error}</ErrorAlert>}

      <Panel
        icon="table"
        title="Sensor readings"
        subtitle={
          level
            ? `Only readings where ${metric.label.toLowerCase()} is at ${BAND_STYLE[level.level].label.toLowerCase()} level (${guide?.label}).`
            : `Values above the safe level are marked with their level${guide ? ` from the ${guide.label}` : ''}.`
        }
        busy={query.status === 'loading'}
        className={query.status === 'loading' && result ? 'is-refreshing' : undefined}
        actions={
          <Button
            size="sm"
            variant="outline-secondary"
            disabled={!result || result.items.length === 0}
            title="Download the readings on this page as a CSV file"
            onClick={() => result && downloadText(readingsFileName(page), readingsCsv(result.items, columns))}
          >
            <Icon name="download" className="me-1" />
            Download CSV
          </Button>
        }
      >
        <ReadingsLegend columns={columns} guide={guide} />
        <ReadingsTable rows={result?.items} columns={columns} highlighted={metric.code} guide={guide} />
        {result && result.totalItems > 0 && (
          <Card.Footer as="nav" className="d-flex align-items-center justify-content-between" aria-label="Pages">
            <span className="small text-secondary">
              {formatNumber(page * PAGE_SIZE + 1, 0)}–{formatNumber(Math.min((page + 1) * PAGE_SIZE, result.totalItems), 0)} of{' '}
              {formatNumber(result.totalItems, 0)}
            </span>
            <ButtonGroup size="sm">
              <Button variant="outline-secondary" disabled={page === 0} onClick={() => setPaging({ scope, page: page - 1 })}>
                <Icon name="chevron-left" className="me-1" />
                Newer
              </Button>
              <Button
                variant="outline-secondary"
                disabled={page + 1 >= result.totalPages}
                onClick={() => setPaging({ scope, page: page + 1 })}
              >
                Older
                <Icon name="chevron-right" className="ms-1" />
              </Button>
            </ButtonGroup>
          </Card.Footer>
        )}
      </Panel>
    </>
  )
}
