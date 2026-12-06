import { useId } from 'react'
import { Badge, Card, Col, ProgressBar, Row } from 'react-bootstrap'
import type { BandLimits, BandSummary, HealthBand, HealthGuideView, LocationStatistics, MetricView, Overview } from '../api/types'
import { BandBadge } from '../components/BandKey'
import { Icon, IconChip } from '../components/Icon'
import { BAND_STYLE, BANDS, describeBand } from '../lib/bands'
import { decimalsFor, formatFixed, formatMeasure, formatNumber } from '../lib/format'
import { summaryTiles, type TileData, verdict } from './summary'

interface Props {
  readonly overview: Overview
  readonly metric: MetricView
  readonly guide: HealthGuideView | undefined
  readonly limits: BandLimits | undefined
  readonly locations: readonly LocationStatistics[]
}

/** The headline: the air-quality level of the chosen variable, then the supporting figures. */
export function KpiTiles(props: Props) {
  return (
    <Row as="section" className="g-3 mb-4" aria-label="Summary">
      <Col xl={5}>
        <AirQualityCard {...props} />
      </Col>
      <Col xl={7}>
        <Row xs={2} md={3} className="g-3 h-100">
          {summaryTiles(props).map((tile) => (
            <Col key={tile.key}>
              <Tile tile={tile} />
            </Col>
          ))}
        </Row>
      </Col>
    </Row>
  )
}

// ---------------------------------------------------------------- the air-quality card

function AirQualityCard({ overview, metric, guide, limits }: Props) {
  const result = verdict(overview, limits)
  const tone = result.kind === 'graded' ? BAND_STYLE[result.band].variant : 'neutral'
  const decimals = decimalsFor(metric.code)

  return (
    <Card as="section" className={`hero hero-${tone} h-100`} aria-labelledby="hero-title">
      <Card.Body className="d-flex flex-column gap-3">
        <div className="heading-row">
          <IconChip name="lungs" />
          <div className="heading-text">
            <h3 id="hero-title" className="panel-title">
              Air quality level
            </h3>
            <p className="panel-subtitle">
              {metric.label} · average of {formatNumber(overview.statistics.samples, 0)} readings
            </p>
          </div>
        </div>

        {result.kind === 'no-readings' && <p className="mb-0">No readings match the current filters.</p>}
        {result.kind !== 'no-readings' && (
          <div className="hero-reading">
            <Icon name={result.kind === 'graded' ? BAND_STYLE[result.band].icon : 'info-circle'} className="hero-icon" />
            <p className="hero-band">{result.kind === 'graded' ? BAND_STYLE[result.band].label : 'No health levels'}</p>
            <p className="hero-value">{formatMeasure(result.average, metric.unit, decimals)} on average</p>
          </div>
        )}
        {result.kind === 'graded' && <p className="mb-0">{describeBand(result.band, result.limits, metric.unit)}</p>}
        {result.kind === 'ungraded' && (
          <p className="mb-0">
            {metric.label} has no safe, warning or high levels in this guide. Choose a pollutant such as nitrogen dioxide or PM2.5
            to see them.
          </p>
        )}
        {result.kind === 'graded' && overview.statistics.bands && <BandSplit bands={overview.statistics.bands} />}

        {guide && (
          <p className="hero-source mt-auto">
            <Icon name="heart-pulse" className="me-1" />
            Levels from the {guide.label}
            {limits ? `, set for ${limits.averaging}s; single readings are indicative.` : '.'}{' '}
            <a href={guide.sourceUrl} target="_blank" rel="noreferrer">
              Source
              <Icon name="box-arrow-up-right" className="ms-1" />
            </a>
          </p>
        )}
      </Card.Body>
    </Card>
  )
}

/** Readings per band as one stacked bar, with the counts written out. */
function BandSplit({ bands }: { readonly bands: BandSummary }) {
  const counts: Readonly<Record<HealthBand, number>> = { SAFE: bands.safe, WARNING: bands.warning, HIGH: bands.high }
  const total = bands.safe + bands.warning + bands.high
  if (total === 0) {
    return null
  }
  return (
    <figure className="band-split mb-0">
      <ProgressBar role="img" aria-label={`${bands.safe} safe, ${bands.warning} warning and ${bands.high} high readings`}>
        {BANDS.filter((band) => counts[band] > 0).map((band) => (
          <ProgressBar key={band} variant={BAND_STYLE[band].variant} now={(counts[band] / total) * 100} />
        ))}
      </ProgressBar>
      <figcaption className="band-split-legend">
        {BANDS.map((band) => (
          <span key={band}>
            <Icon name={BAND_STYLE[band].icon} className={`text-${BAND_STYLE[band].variant}`} />
            <strong>{formatNumber(counts[band], 0)}</strong> {BAND_STYLE[band].label.toLowerCase()}
            <span className="text-secondary"> {formatFixed((counts[band] / total) * 100, 0)}%</span>
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------- the summary tiles

function Tile({ tile }: { readonly tile: TileData }) {
  const labelId = useId()
  return (
    <Card className="kpi-tile h-100" role="group" aria-labelledby={labelId}>
      <Card.Body>
        <div className="kpi-head">
          <IconChip name={tile.icon} size="sm" />
          <span id={labelId} className="kpi-label">
            {tile.label}
          </span>
        </div>
        <div className="kpi-value">{tile.value}</div>
        <div className="kpi-detail">
          {tile.note?.kind === 'band' && <BandBadge band={tile.note.band} className="me-1" />}
          {tile.note?.kind === 'check' && (
            <Badge bg="info-subtle" text="info-emphasis" className="me-1 border border-info-subtle">
              <Icon name="exclamation-circle-fill" className="me-1" />
              Check
            </Badge>
          )}
          {tile.detail}
        </div>
      </Card.Body>
    </Card>
  )
}
