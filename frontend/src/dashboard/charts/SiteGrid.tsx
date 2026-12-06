import { Table } from 'react-bootstrap'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, type TooltipContentProps, XAxis, type XAxisTickContentProps, YAxis } from 'recharts'
import type { BandLimits, LocationStatistics, MetricView, SensorSeries, TimeBucket } from '../../api/types'
import { BandText } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { BAND_STYLE, bandSpans, classify, visibleLimits } from '../../lib/bands'
import { INK, NEUTRAL_SERIES } from '../../lib/colors'
import { decimalsFor, formatDateTime, formatFixed, formatMeasure, formatNumber, humanise, shortLocation } from '../../lib/format'
import { type NiceScale, niceScale } from '../../lib/scales'
import { AXIS_LINE, AXIS_TICK, CURSOR, GRID } from './axis'
import { AVERAGE_COLOR, BUCKET_PREFIX } from './siteSeries'
import { TimeTick } from './TimeTick'
import { TooltipCard } from './TooltipCard'

interface Props {
  /** The sites to draw, highest average first. */
  readonly sites: readonly LocationStatistics[]
  readonly series: readonly SensorSeries[]
  /** The average of all sites at each time, when there is more than one site. */
  readonly averages?: ReadonlyMap<string, number>
  readonly metric: MetricView
  readonly limits?: BandLimits
}

/**
 * Every site at once: a small chart for each, highest average first, all on the same scale so their
 * heights compare, over the same tinted bands as the single view. Selecting a site opens it on its own.
 */
export function SiteGrid({
  sites,
  series,
  averages,
  metric,
  limits,
  bucket,
  onOpen,
  hint,
}: Props & {
  readonly bucket: TimeBucket
  readonly onOpen: (sensorId: string) => void
  /** The id of the text that says what selecting a site does: each site's button is described by it. */
  readonly hint: string
}) {
  const bySensor = new Map(series.map((entry) => [entry.sensorId, entry]))
  const times = series.flatMap((entry) => entry.points.map((point) => Date.parse(point.timestamp)))
  if (times.length === 0) {
    return <EmptyChart />
  }
  const xDomain: [number, number] = [Math.min(...times), Math.max(...times)]
  const values = [...series.flatMap((entry) => entry.points.map((point) => point.average)), ...(averages?.values() ?? [])]
  const yScale = niceScale([...values, ...visibleLimits(limits, Math.max(...values))], 2)
  const decimals = decimalsFor(metric.code)

  return (
    <ol className="site-grid" aria-label={`${metric.label} at each site, highest average first`}>
      {sites.map((site) => {
        const entry = bySensor.get(site.sensorId)
        return (
          entry && (
            <li key={site.sensorId} className="site-tile">
              <div className="site-tile-head">
                <h4 className="site-tile-name">
                  <button type="button" className="site-tile-open" aria-describedby={hint} onClick={() => onOpen(site.sensorId)}>
                    {shortLocation(site.locationName)}
                  </button>
                </h4>
                <span className="site-tile-average">{formatMeasure(site.average, metric.unit, decimals)}</span>
              </div>
              <div className="site-tile-meta">
                <span>
                  {site.sensorId} · {humanise(site.siteType)}
                </span>
                {limits && <BandText band={classify(site.average, limits)} />}
              </div>
              {/* Hover for a day's figures; a click opens the site, as its name does from the keyboard. */}
              <div className="site-tile-chart" aria-hidden="true" onClick={() => onOpen(site.sensorId)}>
                <MiniChart
                  entry={entry}
                  site={shortLocation(site.locationName)}
                  averages={averages}
                  xDomain={xDomain}
                  yScale={yScale}
                  metric={metric}
                  bucket={bucket}
                  limits={limits}
                />
              </div>
            </li>
          )
        )
      })}
    </ol>
  )
}

interface MiniChartProps {
  readonly entry: SensorSeries
  readonly site: string
  readonly metric: MetricView
  readonly bucket: TimeBucket
  readonly averages?: ReadonlyMap<string, number>
  readonly xDomain: [number, number]
  readonly yScale: NiceScale
  readonly limits?: BandLimits
}

/** Up to this many points each is dotted in the colour of its level, as in the single view. */
const DOT_LIMIT = 40

/** One site's line on the shared scale, its readings dotted in their levels' colours. */
function MiniChart({ entry, site, averages, xDomain, yScale, metric, bucket, limits }: MiniChartProps) {
  const decimals = decimalsFor(metric.code)
  const lineColor = limits ? INK.line : NEUTRAL_SERIES
  const data = entry.points.map((point) => ({ time: Date.parse(point.timestamp), value: point.average, average: averages?.get(point.timestamp) }))
  const span = xDomain[1] - xDomain[0]
  const renderDot = ({ cx, cy, index, payload }: { cx?: number; cy?: number; index?: number; payload?: { value: number } }) =>
    cx == null || cy == null || !payload || !limits ? (
      <g key={`dot-${index}`} />
    ) : (
      <circle key={`dot-${index}`} cx={cx} cy={cy} r={2.6} fill={BAND_STYLE[classify(payload.value, limits)].color} stroke={INK.surface} strokeWidth={1} />
    )
  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    const datum = active ? (payload?.[0]?.payload as { time: number; value: number; average?: number } | undefined) : undefined
    if (!datum) return null
    return (
      <TooltipCard
        heading={`${BUCKET_PREFIX[bucket]}${formatDateTime(datum.time)}`}
        rows={[
          { key: 'site', label: site, value: formatMeasure(datum.value, metric.unit, decimals), color: lineColor, band: limits && classify(datum.value, limits) },
          ...(datum.average === undefined ? [] : [{ key: 'average', label: 'Average of all sites', value: formatMeasure(datum.average, metric.unit, decimals), color: AVERAGE_COLOR }]),
        ]}
      />
    )
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
        {limits &&
          bandSpans(limits, yScale.domain).map((band) => (
            <ReferenceArea key={band.band} y1={band.from} y2={band.to} fill={BAND_STYLE[band.band].color} fillOpacity={0.1} stroke="none" ifOverflow="hidden" />
          ))}
        <CartesianGrid {...GRID} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={xDomain}
          ticks={xDomain}
          tick={(props: XAxisTickContentProps) => <TimeTick tick={props} domain={xDomain} span={span} />}
          axisLine={AXIS_LINE}
          tickLine={false}
          interval={0}
          height={20}
        />
        <YAxis domain={yScale.domain} ticks={yScale.ticks} tick={AXIS_TICK} axisLine={false} tickLine={false} width={30} tickFormatter={(value: number) => formatNumber(value, 0)} />
        <Line type="linear" dataKey="average" stroke={AVERAGE_COLOR} strokeWidth={1.25} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} connectNulls />
        <Tooltip cursor={CURSOR} content={renderTooltip} />
        <Line
          type="linear"
          dataKey="value"
          stroke={lineColor}
          strokeWidth={2}
          strokeLinejoin="round"
          dot={limits && data.length <= DOT_LIMIT ? renderDot : false}
          activeDot={{ r: 4.5, fill: lineColor, stroke: INK.surface, strokeWidth: 1.5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

/** The grid as a table: a row for each time, a column for each site in the grid's order. */
export function AllSitesTable({ sites, series, averages, metric }: Props) {
  const decimals = decimalsFor(metric.code)
  const pointsBySensor = new Map(series.map((entry) => [entry.sensorId, new Map(entry.points.map((point) => [point.timestamp, point]))]))
  const timestamps = [...new Set(series.flatMap((entry) => entry.points.map((point) => point.timestamp)))].sort()
  const unit = <span className="d-block small text-secondary fw-normal">{metric.unit}</span>
  return (
    <Table size="sm" hover className="tabular mb-0">
      <thead>
        <tr>
          <th scope="col">Time (UK)</th>
          {sites.map((site) => (
            <th key={site.sensorId} scope="col" className="text-end text-nowrap">
              {shortLocation(site.locationName)}
              {unit}
            </th>
          ))}
          {averages && (
            <th scope="col" className="text-end text-nowrap">
              All sites
              {unit}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {timestamps.map((timestamp) => (
          <tr key={timestamp}>
            <td className="text-nowrap">{formatDateTime(timestamp)}</td>
            {sites.map((site) => {
              const point = pointsBySensor.get(site.sensorId)?.get(timestamp)
              return (
                <td key={site.sensorId} className="text-end">
                  {point ? formatFixed(point.average, decimals + (point.samples > 1 ? 1 : 0)) : '—'}
                </td>
              )
            })}
            {averages && <td className="text-end">{formatFixed(averages.get(timestamp), decimals + 1)}</td>}
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
