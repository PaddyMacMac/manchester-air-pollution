import type { ReactNode } from 'react'
import { Button, ButtonGroup, Card, Col, Form, Row } from 'react-bootstrap'
import type { MetricCategory, MetricView } from '../api/types'
import { Icon, IconChip } from '../components/Icon'
import type { Catalog } from '../dashboard/useCatalog'
import { findGuide, limitsFor } from '../lib/bands'
import { toUkInputValue } from '../lib/format'
import { LocationSearch } from './LocationSearch'
import {
  activePreset,
  BUCKET_PHRASES,
  type BucketChoice,
  BUCKETS,
  clearFilters,
  dataSpan,
  type FilterSettings,
  hasFilters,
  isInverted,
  LEVEL_CHOICES,
  type LevelChoice,
  presetRange,
  RANGE_PRESETS,
  resolveBucket,
} from './settings'

const CATEGORY_LABELS: Readonly<Record<MetricCategory, string>> = {
  POLLUTANT: 'Pollutants (AQMesh)',
  WEATHER: 'Weather (AQMesh)',
  TRAFFIC: 'Traffic (VivaCity)',
  DEVICE: 'AQMesh pod health',
}

interface Props {
  readonly settings: FilterSettings
  readonly onChange: (settings: FilterSettings) => void
  readonly catalog: Catalog
  /** The dashboard picks a chart interval; the readings table can filter by health level instead. */
  readonly page: 'dashboard' | 'readings'
  /** Inside the card of the charts it drives, rather than a card of its own. */
  readonly embedded?: boolean
}

/** The variables, grouped by where they come from: shared by this panel and the bar that follows the page. */
export function MetricOptions({ metrics }: { readonly metrics: readonly MetricView[] }) {
  return (Object.keys(CATEGORY_LABELS) as MetricCategory[]).map((category) => (
    <optgroup key={category} label={CATEGORY_LABELS[category]}>
      {metrics
        .filter((entry) => entry.category === category)
        .map((entry) => (
          <option key={entry.code} value={entry.code}>
            {entry.label}
          </option>
        ))}
    </optgroup>
  ))
}

function FieldLabel({ icon, htmlFor, children }: { readonly icon: string; readonly htmlFor?: string; readonly children: ReactNode }) {
  return (
    <Form.Label htmlFor={htmlFor} className="filter-label">
      <Icon name={icon} />
      {children}
    </Form.Label>
  )
}

/** Search and filter: one panel beside the charts or table it scopes, shared by the dashboard and the readings table. */
export function FilterPanel({ settings, onChange, catalog, page, embedded = false }: Props) {
  const update = (changes: Partial<FilterSettings>) => onChange({ ...settings, ...changes })
  const span = dataSpan(catalog.sensors)
  const preset = activePreset(settings, span)
  const automaticLabel = BUCKET_PHRASES[resolveBucket({ ...settings, bucket: 'AUTO' }, span)]
  const inverted = isInverted(settings)
  const metric = catalog.metrics.find((entry) => entry.code === settings.metric)
  const graded = limitsFor(findGuide(catalog.guides, settings.guide), settings.metric) !== undefined

  const Heading = embedded ? 'h4' : 'h2'
  const fields = (
    <>
      <div className="heading-row mb-3">
        <IconChip name="sliders2" />
        <div className="heading-text">
          <Heading id="filter-title" className="panel-title">
            Search and filter
          </Heading>
          <p className="panel-subtitle">{page === 'dashboard' ? 'The charts on the dashboard follow these choices.' : 'The table below follows these choices.'}</p>
        </div>
        {hasFilters(settings) && (
          <Button size="sm" variant="link" className="flex-none" onClick={() => onChange(clearFilters(settings))}>
            <Icon name="x-circle" className="me-1" />
            Clear filters
          </Button>
        )}
      </div>

      <Row className="g-3">
        {/* What, where, then when: as the how-to guide puts it. Two to a row on a tablet, four on a wide screen. */}
        <Col md={6} xl={3}>
          <FieldLabel icon="cloud-haze2" htmlFor="filter-metric">
            Environmental variable
          </FieldLabel>
          <Form.Select id="filter-metric" value={settings.metric} onChange={(event) => update({ metric: event.target.value })}>
            <MetricOptions metrics={catalog.metrics} />
          </Form.Select>
        </Col>
        <Col md={6} xl={3}>
          <LocationSearch sensors={catalog.sensors} selected={settings.sensorIds} onChange={(sensorIds) => update({ sensorIds })} />
        </Col>
        <Col sm={6} xl={3}>
          <FieldLabel icon="calendar-event" htmlFor="filter-from">
            From (UK time)
          </FieldLabel>
          <Form.Control
            id="filter-from"
            type="datetime-local"
            value={settings.from || (span.first ? toUkInputValue(span.first) : '')}
            isInvalid={inverted}
            onChange={(event) => update({ from: event.target.value })}
          />
        </Col>
        <Col sm={6} xl={3}>
          <FieldLabel icon="calendar-check" htmlFor="filter-to">
            To (UK time)
          </FieldLabel>
          <Form.Control
            id="filter-to"
            type="datetime-local"
            value={settings.to || (span.last ? toUkInputValue(span.last) : '')}
            isInvalid={inverted}
            onChange={(event) => update({ to: event.target.value })}
          />
          <Form.Control.Feedback type="invalid">The start is after the end, so the dates are not applied.</Form.Control.Feedback>
        </Col>
      </Row>

      <Row className="g-3 mt-0 filter-secondary">
        <Col md={6} xl={3}>
          <span className="filter-label">
            <Icon name="lightning-charge" />
            Quick dates
          </span>
          <ButtonGroup size="sm" aria-label="Quick dates" className="w-100">
            {RANGE_PRESETS.map((entry) => (
              <Button
                key={entry.value}
                variant="outline-secondary"
                active={preset === entry.value}
                aria-pressed={preset === entry.value}
                onClick={() => update(presetRange(entry.value, span))}
              >
                {entry.label}
              </Button>
            ))}
          </ButtonGroup>
        </Col>
        <Col sm={6} xl={3}>
          {page === 'dashboard' ? (
            <>
              <FieldLabel icon="hourglass-split" htmlFor="filter-bucket">
                Time interval
              </FieldLabel>
              <Form.Select
                id="filter-bucket"
                value={settings.bucket}
                onChange={(event) => update({ bucket: event.target.value as BucketChoice })}
              >
                {BUCKETS.map((bucket) => (
                  <option key={bucket.value} value={bucket.value}>
                    {bucket.value === 'AUTO' ? `Automatic: ${automaticLabel}` : bucket.label}
                  </option>
                ))}
              </Form.Select>
            </>
          ) : (
            <>
              <FieldLabel icon="activity" htmlFor="filter-level">
                Level of {metric?.label ?? settings.metric}
              </FieldLabel>
              <Form.Select
                id="filter-level"
                value={graded ? settings.level : 'ANY'}
                disabled={!graded}
                title={graded ? undefined : 'This variable has no health levels in the chosen guide'}
                onChange={(event) => update({ level: event.target.value as LevelChoice })}
              >
                {LEVEL_CHOICES.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </Form.Select>
            </>
          )}
        </Col>
        <Col sm={6} xl={3}>
          <FieldLabel icon="heart-pulse" htmlFor="filter-guide">
            Health levels from
          </FieldLabel>
          <Form.Select id="filter-guide" value={settings.guide} onChange={(event) => update({ guide: event.target.value })}>
            {catalog.guides.map((guide) => (
              <option key={guide.code} value={guide.code}>
                {guide.label}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={6} xl={3}>
          <span className="filter-label">
            <Icon name="patch-check" />
            Data quality
          </span>
          <Form.Check
            type="switch"
            role="switch"
            id="filter-flagged"
            label="Include CHECK_CAL readings"
            checked={settings.includeFlagged}
            onChange={(event) => update({ includeFlagged: event.target.checked })}
          />
          <Form.Check
            type="switch"
            role="switch"
            id="filter-zero-filled"
            label="Include zero-filled values"
            checked={settings.includeZeroFilled}
            onChange={(event) => update({ includeZeroFilled: event.target.checked })}
          />
        </Col>
      </Row>
    </>
  )

  return embedded ? (
    <section className="filter-panel filter-panel-embedded" aria-labelledby="filter-title">
      {fields}
    </section>
  ) : (
    <Card as="section" className="filter-panel mb-4" aria-labelledby="filter-title">
      <Card.Body>{fields}</Card.Body>
    </Card>
  )
}
