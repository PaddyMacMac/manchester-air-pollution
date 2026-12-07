import { lazy, type ReactNode, Suspense, useState } from 'react'
import { Col, Form, Row, ToggleButton, ToggleButtonGroup } from 'react-bootstrap'
import type { BandLimits, HealthGuideView, MetricView, TimeBucket } from '../api/types'
import { BandLegend } from '../components/BandKey'
import { Loading } from '../components/Feedback'
import { classify, countBands } from '../lib/bands'
import { formatNumber } from '../lib/format'
import { describeCorrelation } from '../lib/stats'
import { ChartCard } from './ChartCard'
import { CorrelationScatter, CorrelationTable, ScatterShapes } from './charts/CorrelationScatter'
import { HourlyProfile, HourlyProfileTable } from './charts/HourlyProfile'
import type { MapValue } from './charts/sensorMapModel'
import { LocationRanking, LocationTable } from './charts/LocationRanking'
import { SiteChartCard } from './charts/SiteTimeSeries'
import { DashboardInsights } from './DashboardInsights'
import { DashboardSection } from './DashboardSection'
import { KpiTiles } from './KpiTiles'
import type { Catalog } from './useCatalog'
import type { DashboardData } from './useDashboardData'

/** Leaflet is the largest library on the page, so the map loads in its own chunk. */
const SensorMap = lazy(() => import('./charts/SensorMap').then((module) => ({ default: module.SensorMap })))

interface Props {
  readonly data: DashboardData
  /** True while newer data loads; the charts keep the previous answer meanwhile. */
  readonly busy: boolean
  readonly catalog: Catalog
  readonly metric: MetricView
  readonly guide: HealthGuideView | undefined
  readonly limits: BandLimits | undefined
  readonly bucket: TimeBucket
  readonly comparison: MetricView
  readonly onComparisonChange: (metricCode: string) => void
  /** What the figures are for (variable, places, dates, guide), with a way to the filters. */
  readonly scope: ReactNode
  /** The search and filter fields: at the top of the card of sites over time, the first chart they drive. */
  readonly filters: ReactNode
}

/** The dashboard's four questions, each answered by its charts, all for the same filters and variable. */
export function DashboardCharts({ data, busy, catalog, metric, guide, limits, bucket, comparison, onComparisonChange, scope, filters }: Props) {
  const [mapValue, setMapValue] = useState<MapValue>('latest')
  const legend = <BandLegend metric={metric} guide={guide} limits={limits} />
  const { correlation } = data
  const scatterCounts = limits ? countBands(correlation.points.map((point) => classify(point.y, limits))) : undefined
  const subject = metric.label.toLowerCase()

  return (
    <div className={busy ? 'is-refreshing' : undefined}>
      <DashboardSection
        id="section-safe"
        title="Is the air safe?"
        lead={
          limits && guide
            ? `The level of ${subject} across the places and dates you chose, graded against the ${guide.label}.`
            : `${metric.label} across the places and dates you chose. This guide has no health levels for it, so it is not graded.`
        }
      >
        {scope}
        <KpiTiles overview={data.overview} metric={metric} guide={guide} limits={limits} locations={data.locations} />
      </DashboardSection>


      <DashboardSection
        id="section-sites"
        title="How has each site changed over time?"
        lead="See every site together on the same scale, highest average first, or one site on its own with its figures, next to the average of all sites."
      >
        <SiteChartCard series={data.series} locations={data.locations} metric={metric} bucket={bucket} limits={limits} legend={legend} busy={busy} filters={filters} />
      </DashboardSection>

      <DashboardSection
        id="section-worst"
        title="When and where is it worst?"
        lead="The average against the health levels, the hours of the day that are worst, and the places that are worst, on a chart and on the map."
      >
        <DashboardInsights overview={data.overview} hourly={data.hourly} locations={data.locations} metric={metric} limits={limits} />
        <Row className="g-4 mb-4">
          <Col xl={6}>
            <ChartCard
              icon="bar-chart-line"
              title={`Average ${metric.label} by location`}
              subtitle={`${metric.unit} · highest first`}
              busy={busy}
              table={() => <LocationTable locations={data.locations} metric={metric} limits={limits} />}
            >
              {legend}
              <LocationRanking locations={data.locations} metric={metric} limits={limits} />
            </ChartCard>
          </Col>
          <Col xl={6}>
            <ChartCard
              icon="map"
              title="Sensor map"
              subtitle={
                mapValue === 'latest'
                  ? `${metric.label}: the latest reading at each sensor, on OpenStreetMap`
                  : `${metric.label}: the average at each sensor over the period, on OpenStreetMap`
              }
              busy={busy}
              actions={
                <ToggleButtonGroup type="radio" name="map-value" size="sm" value={mapValue} onChange={(next: MapValue) => setMapValue(next)} aria-label="Show on the map">
                  <ToggleButton id="map-value-latest" value="latest" variant="outline-secondary">
                    Latest
                  </ToggleButton>
                  <ToggleButton id="map-value-average" value="average" variant="outline-secondary">
                    Average
                  </ToggleButton>
                </ToggleButtonGroup>
              }
              table={() => <LocationTable locations={data.locations} metric={metric} limits={limits} />}
            >
              {legend}
              <Suspense fallback={<Loading label="Loading the map…" />}>
                <SensorMap locations={data.locations} metric={metric} limits={limits} shown={mapValue} />
              </Suspense>
            </ChartCard>
          </Col>
        </Row>
        <ChartCard
          icon="clock"
          title={`${metric.label} by hour of day`}
          subtitle={`${metric.unit} · average for each type of site and hour, UK time`}
          busy={busy}
          table={() => <HourlyProfileTable points={data.hourly} metric={metric} limits={limits} />}
        >
          {legend}
          <HourlyProfile points={data.hourly} metric={metric} limits={limits} />
        </ChartCard>
      </DashboardSection>

      <DashboardSection
        id="section-related"
        title={`What goes with higher ${subject}?`}
        lead={
          <>
            Compare with traffic, the weather or another pollutant. Each dot is one reading, the line shows the trend, and{' '}
            <em>r</em> says how closely the two move together, from 0 (not at all) to 1 (in step).
          </>
        }
      >
        <ChartCard
          icon="intersect"
          title={`${metric.label} against ${comparison.label.toLowerCase()}`}
          subtitle={
            correlation.samples > 0
              ? `r = ${formatNumber(correlation.coefficient, 2)} · ${describeCorrelation(correlation.coefficient)} · ${formatNumber(correlation.samples, 0)} readings${correlation.truncated ? `, ${formatNumber(correlation.points.length, 0)} plotted` : ''}`
              : 'no paired readings'
          }
          busy={busy}
          actions={
            <Form.Select size="sm" className="compare-select" aria-label="Compare with" value={comparison.code} onChange={(event) => onComparisonChange(event.target.value)}>
              {catalog.metrics
                .filter((candidate) => candidate.code !== metric.code)
                .map((candidate) => (
                  <option key={candidate.code} value={candidate.code}>
                    vs {candidate.label}
                  </option>
                ))}
            </Form.Select>
          }
          table={() => <CorrelationTable correlation={correlation} x={comparison} y={metric} limits={limits} />}
        >
          <div className="d-flex align-items-start gap-2">
            {limits && <ScatterShapes />}
            <BandLegend metric={metric} guide={guide} limits={limits} counts={scatterCounts} />
          </div>
          <CorrelationScatter correlation={correlation} x={comparison} y={metric} limits={limits} />
        </ChartCard>
      </DashboardSection>
    </div>
  )
}
