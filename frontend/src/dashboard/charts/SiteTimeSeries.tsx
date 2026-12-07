import { type ReactNode, useId, useRef, useState } from 'react'
import { Form, Table, ToggleButton, ToggleButtonGroup } from 'react-bootstrap'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  type XAxisTickContentProps,
  YAxis,
} from 'recharts'
import type { BandLimits, LocationStatistics, MetricView, SensorSeries, TimeBucket } from '../../api/types'
import { BandText } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { Icon } from '../../components/Icon'
import { BUCKET_PHRASES } from '../../filters/settings'
import { BAND_STYLE, bandSpans, classify, limitLines, visibleLimits } from '../../lib/bands'
import { INK, NEUTRAL_SERIES } from '../../lib/colors'
import { decimalsFor, formatDateTime, formatFixed, formatMeasure, formatNumber, humanise, shortLocation } from '../../lib/format'
import { niceScale, timeTicks } from '../../lib/scales'
import { ChartCard } from '../ChartCard'
import { AXIS_LINE, AXIS_TICK, CURSOR, GRID } from './axis'
import { AllSitesTable, SiteGrid } from './SiteGrid'
import { AVERAGE_COLOR, allSitesAverage, BUCKET_PREFIX, rankedSites } from './siteSeries'
import { TimeTick } from './TimeTick'
import { TooltipCard } from './TooltipCard'

interface Datum {
  readonly time: number
  readonly value: number
  readonly minimum: number
  readonly maximum: number
  readonly samples: number
  /** The average of all sites at the same time, when there is more than one site. */
  readonly average?: number
}

interface Props {
  readonly series: readonly SensorSeries[]
  /** One row per site; the picker lists them highest average first. */
  readonly locations: readonly LocationStatistics[]
  readonly metric: MetricView
  readonly bucket: TimeBucket
  readonly limits?: BandLimits
  /** The health-level key, shown above the chart. */
  readonly legend: ReactNode
  readonly busy: boolean
  /** The search and filter fields, at the top of the card: they choose what the chart shows. */
  readonly filters?: ReactNode
}

/** Up to this many points (a month of daily averages) each one is marked in the colour of its level. */
const DOT_LIMIT = 40

/** Every site together, or one site in detail. */
type SitesShown = 'all' | 'one'

/**
 * Each site over time, two ways. *All sites*: a small chart for every site on one scale, highest
 * average first. *One site*: the site picked from the list beside the title, with its figures. Both
 * draw tinted bands (green up to the safe level, amber up to the high level, red above it) and a
 * dashed line for the average of all sites.
 */
export function SiteChartCard({ series, locations, metric, bucket, limits, legend, busy, filters }: Props) {
  const ranked = rankedSites(locations, series)
  const [shown, setShown] = useState<SitesShown>('all')
  const [chosenId, setChosenId] = useState<string | undefined>(undefined)
  const card = useRef<HTMLDivElement>(null)
  const sitePicker = useRef<HTMLSelectElement>(null)
  const id = useId()
  const chosen = series.find((entry) => entry.sensorId === chosenId) ?? series.find((entry) => entry.sensorId === ranked[0]?.sensorId) ?? series[0]
  const stats = chosen && locations.find((location) => location.sensorId === chosen.sensorId)
  const decimals = decimalsFor(metric.code)
  const averages = bucket === 'RAW' || series.length < 2 ? undefined : allSitesAverage(series)
  const data: Datum[] = chosen
    ? chosen.points.map((point) => ({
        time: Date.parse(point.timestamp),
        value: point.average,
        minimum: point.minimum,
        maximum: point.maximum,
        samples: point.samples,
        average: averages?.get(point.timestamp),
      }))
    : []
  const siteName = chosen ? shortLocation(chosen.locationName) : ''
  const lineColor = limits ? INK.line : NEUTRAL_SERIES

  /** From a tile of the grid: that site on its own, with the card's top and the site list in view. */
  const openSite = (sensorId: string) => {
    setChosenId(sensorId)
    setShown('one')
    requestAnimationFrame(() => {
      if ((card.current?.getBoundingClientRect().top ?? 0) < 0) {
        card.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
      // The tile's button is gone, so keyboard focus moves on to the list that picks the site.
      sitePicker.current?.focus({ preventScroll: true })
    })
  }

  const sitesSwitch = (
    <ToggleButtonGroup type="radio" name={`${id}-sites`} size="sm" value={shown} onChange={(next: SitesShown) => setShown(next)} aria-label="Sites shown">
      <ToggleButton id={`${id}-all`} value="all" variant="outline-secondary">
        <Icon name="grid-3x2-gap" className="me-1" />
        All sites
      </ToggleButton>
      <ToggleButton id={`${id}-one`} value="one" variant="outline-secondary">
        <Icon name="graph-up" className="me-1" />
        One site
      </ToggleButton>
    </ToggleButtonGroup>
  )

  const picker = (
    <label className="site-picker">
      <span className="site-picker-label">Site</span>
      <Form.Select
        ref={sitePicker}
        size="sm"
        aria-label="Site shown"
        value={chosen?.sensorId ?? ''}
        onChange={(event) => setChosenId(event.target.value)}
        disabled={ranked.length < 2}
      >
        {ranked.map((location) => {
          const band = limits && classify(location.average, limits)
          return (
            <option key={location.sensorId} value={location.sensorId}>
              {shortLocation(location.locationName)}: {formatMeasure(location.average, metric.unit, decimals)}
              {band ? `, ${BAND_STYLE[band].label.toLowerCase()}` : ''}
            </option>
          )
        })}
      </Form.Select>
    </label>
  )

  const averageKey = averages && (
    <li>
      <span className="series-swatch is-dashed" style={{ borderColor: AVERAGE_COLOR }} />
      Average of all {series.length} sites
    </li>
  )

  if (shown === 'all') {
    return (
      <div ref={card} className="site-card">
        <ChartCard
          icon="graph-up"
          title={`${metric.label} over time`}
          subtitle={`${metric.unit}, ${BUCKET_PHRASES[bucket]} · same scale on every chart · UK time`}
          busy={busy}
          top={filters}
          actions={sitesSwitch}
          table={() => <AllSitesTable sites={ranked} series={series} averages={averages} metric={metric} />}
        >
          {legend}
          <ul className="series-key" aria-label="Lines on each chart">
            <li>
              <span className="series-swatch" style={{ background: lineColor }} />
              The site
            </li>
            {averageKey}
            <li id={`${id}-hint`}>
              <Icon name="hand-index" />
              Select a site to see it on its own
            </li>
          </ul>
          <SiteGrid sites={ranked} series={series} averages={averages} metric={metric} bucket={bucket} limits={limits} onOpen={openSite} hint={`${id}-hint`} />
        </ChartCard>
      </div>
    )
  }

  return (
    <div ref={card} className="site-card">
      <ChartCard
        icon="graph-up"
        title={`${metric.label} over time`}
        subtitle={`${metric.unit}, ${BUCKET_PHRASES[bucket]} · UK time`}
        busy={busy}
        top={filters}
        actions={
          <>
            {sitesSwitch}
            {picker}
          </>
        }
        table={() => <SiteTable data={data} site={siteName} metric={metric} limits={limits} withAverage={averages !== undefined} />}
      >
        {chosen && stats ? (
          <>
            <dl className="site-figures" aria-label={`Figures for ${chosen.locationName}`}>
              <SiteFigure label="Latest" value={formatMeasure(stats.latestValue, metric.unit, decimals)} detail={formatDateTime(stats.latestAt)} band={limits && classify(stats.latestValue, limits)} />
              <SiteFigure label="Average" value={formatMeasure(stats.average, metric.unit, decimals)} detail="over the period" band={limits && classify(stats.average, limits)} />
              <SiteFigure label="Highest" value={formatMeasure(stats.maximum, metric.unit, decimals)} detail="single reading" band={limits && classify(stats.maximum, limits)} />
              <SiteFigure label="Readings" value={formatNumber(stats.samples, 0)} detail={`${humanise(stats.siteType)} site`} />
            </dl>
            {legend}
            <ul className="series-key" aria-label="Lines on the chart">
              <li>
                <span className="series-swatch" style={{ background: lineColor }} />
                {siteName}
              </li>
              {averageKey}
            </ul>
            <SiteChart data={data} metric={metric} bucket={bucket} limits={limits} siteName={siteName} />
          </>
        ) : (
          <EmptyChart />
        )}
      </ChartCard>
    </div>
  )
}

function SiteFigure({ label, value, detail, band }: { readonly label: string; readonly value: string; readonly detail: string; readonly band?: ReturnType<typeof classify> }) {
  return (
    <div className="site-figure">
      <dt>{label}</dt>
      <dd>
        <span className="site-figure-value">{value}</span>
        {band && <BandText band={band} />}
      </dd>
      <dd className="site-figure-detail">{detail}</dd>
    </div>
  )
}

interface DotProps {
  readonly cx?: number
  readonly cy?: number
  readonly index?: number
  readonly payload?: Datum
}

function SiteChart({ data, metric, bucket, limits, siteName }: { readonly data: readonly Datum[]; readonly metric: MetricView; readonly bucket: TimeBucket; readonly limits?: BandLimits; readonly siteName: string }) {
  if (data.length === 0) {
    return <EmptyChart />
  }
  const times = data.map((datum) => datum.time)
  const xDomain: [number, number] = [Math.min(...times), Math.max(...times)]
  const values = data.flatMap((datum) => (datum.average === undefined ? [datum.value] : [datum.value, datum.average]))
  const yScale = niceScale([...values, ...visibleLimits(limits, Math.max(...values))], 4)
  const span = xDomain[1] - xDomain[0]
  const ticks = timeTicks(xDomain, 6)
  const decimals = decimalsFor(metric.code)
  const lineColor = limits ? INK.line : NEUTRAL_SERIES
  const dotted = data.length <= DOT_LIMIT

  const renderDot = ({ cx, cy, index, payload }: DotProps) => {
    const key = `dot-${index}`
    if (cx == null || cy == null || !payload) return <g key={key} />
    const fill = limits ? BAND_STYLE[classify(payload.value, limits)].color : lineColor
    return <circle key={key} cx={cx} cy={cy} r={4} fill={fill} stroke={INK.surface} strokeWidth={1.5} />
  }

  const renderActiveDot = ({ cx, cy, payload }: DotProps) => {
    const fill = limits && payload ? BAND_STYLE[classify(payload.value, limits)].color : lineColor
    return <circle cx={cx} cy={cy} r={6} fill={fill} stroke={INK.surface} strokeWidth={2} />
  }

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    const datum = active ? (payload?.[0]?.payload as Datum | undefined) : undefined
    if (!datum) return null
    return (
      <TooltipCard
        heading={`${BUCKET_PREFIX[bucket]}${formatDateTime(datum.time)}`}
        rows={[
          { key: 'site', label: siteName, value: formatMeasure(datum.value, metric.unit, decimals), color: lineColor, band: limits && classify(datum.value, limits) },
          ...(datum.average === undefined
            ? []
            : [{ key: 'average', label: 'Average of all sites', value: formatMeasure(datum.average, metric.unit, decimals), color: AVERAGE_COLOR }]),
        ]}
        note={datum.samples > 1 ? `${siteName}: average of ${datum.samples} readings (${formatFixed(datum.minimum, decimals)}–${formatFixed(datum.maximum, decimals)})` : undefined}
      />
    )
  }

  return (
    <div className="site-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data as Datum[]} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          {limits &&
            bandSpans(limits, yScale.domain).map((band) => (
              <ReferenceArea key={band.band} y1={band.from} y2={band.to} fill={BAND_STYLE[band.band].color} fillOpacity={0.1} stroke="none" ifOverflow="hidden" />
            ))}
          <CartesianGrid {...GRID} />
          {limits &&
            limitLines(limits, yScale.domain).map((line) => (
              <ReferenceLine key={line.value} y={line.value} stroke={BAND_STYLE[line.band].color} strokeDasharray="4 3" strokeWidth={1.25} />
            ))}
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={xDomain}
            ticks={ticks}
            tick={(props: XAxisTickContentProps) => <TimeTick tick={props} domain={xDomain} span={span} />}
            axisLine={AXIS_LINE}
            tickLine={false}
            interval={0}
          />
          <YAxis domain={yScale.domain} ticks={yScale.ticks} tick={AXIS_TICK} axisLine={false} tickLine={false} width={42} tickFormatter={(value: number) => formatNumber(value, 0)} />
          <Tooltip cursor={CURSOR} content={renderTooltip} />
          <Line type="linear" dataKey="average" stroke={AVERAGE_COLOR} strokeWidth={1.5} strokeDasharray="6 4" dot={false} activeDot={false} isAnimationActive={false} connectNulls />
          <Line type="linear" dataKey="value" stroke={lineColor} strokeWidth={2.25} strokeLinejoin="round" dot={dotted ? renderDot : false} activeDot={renderActiveDot} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function SiteTable({ data, site, metric, limits, withAverage }: { readonly data: readonly Datum[]; readonly site: string; readonly metric: MetricView; readonly limits?: BandLimits; readonly withAverage: boolean }) {
  const decimals = decimalsFor(metric.code)
  return (
    <Table size="sm" hover className="tabular mb-0">
      <thead>
        <tr>
          <th scope="col">Time (UK)</th>
          <th scope="col" className="text-end">
            {site} ({metric.unit})
          </th>
          {limits && <th scope="col">Level</th>}
          {withAverage && (
            <th scope="col" className="text-end">
              All sites ({metric.unit})
            </th>
          )}
          <th scope="col" className="text-end">
            Readings
          </th>
        </tr>
      </thead>
      <tbody>
        {data.map((datum) => (
          <tr key={datum.time}>
            <td>{formatDateTime(datum.time)}</td>
            <td className="text-end">{formatFixed(datum.value, decimals + (datum.samples > 1 ? 1 : 0))}</td>
            {limits && (
              <td>
                <BandText band={classify(datum.value, limits)} />
              </td>
            )}
            {withAverage && <td className="text-end">{datum.average === undefined ? '—' : formatFixed(datum.average, decimals + 1)}</td>}
            <td className="text-end">{datum.samples}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
