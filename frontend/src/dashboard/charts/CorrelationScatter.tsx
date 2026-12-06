import { Table } from 'react-bootstrap'
import {
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import type { BandLimits, Correlation, CorrelationPoint, HealthBand, MetricView } from '../../api/types'
import { BAND_STYLE, bandSpans, classify, limitLines, visibleLimits } from '../../lib/bands'
import { INK, NEUTRAL_SERIES } from '../../lib/colors'
import { decimalsFor, formatDateTime, formatFixed, formatMeasure, formatNumber } from '../../lib/format'
import { niceScale } from '../../lib/scales'
import { leastSquares } from '../../lib/stats'
import { BandText } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { AXIS_LINE, AXIS_TICK, GRID } from './axis'
import { TooltipCard } from './TooltipCard'

interface Props {
  readonly correlation: Correlation
  readonly x: MetricView
  readonly y: MetricView
  /** Health limits of the y variable, when the chosen guide grades it. */
  readonly limits?: BandLimits
}

interface DotProps {
  readonly cx?: number
  readonly cy?: number
  readonly band?: HealthBand
  /** Smaller, lighter marks for a crowded plot. */
  readonly small?: boolean
}

/** More points than this and the marks shrink, so a crowded plot does not turn into a solid mass. */
const SMALL_MARKS_FROM = 250

/**
 * About 9px marks with a 2px surface ring, inside a 24px transparent hit area. The shape repeats the
 * band so it does not rest on colour: circle for safe, triangle for warning, diamond for high.
 */
function Dot({ cx = 0, cy = 0, band, small = false }: DotProps) {
  const fill = band ? BAND_STYLE[band].color : NEUTRAL_SERIES
  const s = small ? 0.7 : 1
  const ring = { fill, fillOpacity: small ? 0.75 : 0.9, stroke: INK.surface, strokeWidth: small ? 0.75 : 1.5 }
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill="transparent" />
      {band === 'WARNING' ? (
        <path d={`M${cx} ${cy - 6 * s} L${cx + 5.6 * s} ${cy + 4 * s} L${cx - 5.6 * s} ${cy + 4 * s} Z`} {...ring} strokeLinejoin="round" />
      ) : band === 'HIGH' ? (
        <path d={`M${cx} ${cy - 6 * s} L${cx + 6 * s} ${cy} L${cx} ${cy + 6 * s} L${cx - 6 * s} ${cy} Z`} {...ring} strokeLinejoin="round" />
      ) : (
        <circle cx={cx} cy={cy} r={4.75 * s} {...ring} />
      )}
    </g>
  )
}

/** The three marks as a key, in the same shapes and colours as the plot. */
export function ScatterShapes() {
  return (
    <span className="scatter-shapes" aria-hidden="true">
      <svg width="44" height="14" viewBox="0 0 44 14">
        <Dot cx={7} cy={7} band="SAFE" />
        <Dot cx={22} cy={8} band="WARNING" />
        <Dot cx={37} cy={7} band="HIGH" />
      </svg>
    </span>
  )
}

export function CorrelationScatter({ correlation, x, y, limits }: Props) {
  const points = correlation.points
  if (points.length === 0) {
    return <EmptyChart />
  }
  const ys = points.map((point) => point.y)
  const xScale = niceScale(points.map((point) => point.x))
  const yScale = niceScale([...ys, ...visibleLimits(limits, Math.max(...ys))])
  const xDomain = xScale.domain
  const yDomain = yScale.domain
  const trend = leastSquares(points)
  const clamp = (value: number) => Math.min(yDomain[1], Math.max(yDomain[0], value))

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    const point = active ? (payload?.[0]?.payload as CorrelationPoint | undefined) : undefined
    if (!point) return null
    return (
      <TooltipCard
        heading={point.locationName}
        rows={[
          { key: 'y', label: y.label, value: formatMeasure(point.y, y.unit, decimalsFor(y.code)), band: limits && classify(point.y, limits) },
          { key: 'x', label: x.label, value: formatMeasure(point.x, x.unit, decimalsFor(x.code)) },
        ]}
        note={formatDateTime(point.timestamp)}
      />
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ScatterChart margin={{ top: 10, right: 16, bottom: 22, left: 4 }}>
        {limits &&
          bandSpans(limits, yDomain).map((band) => (
            <ReferenceArea
              key={band.band}
              y1={band.from}
              y2={band.to}
              fill={BAND_STYLE[band.band].color}
              fillOpacity={0.08}
              stroke="none"
              ifOverflow="hidden"
            />
          ))}
        <CartesianGrid {...GRID} />
        {limits &&
          limitLines(limits, yDomain).map((line) => (
            <ReferenceLine key={line.value} y={line.value} stroke={BAND_STYLE[line.band].color} strokeDasharray="4 3" strokeWidth={1.25} />
          ))}
        <XAxis
          type="number"
          dataKey="x"
          name={x.label}
          domain={xDomain}
          ticks={xScale.ticks}
          tick={AXIS_TICK}
          axisLine={AXIS_LINE}
          tickLine={false}
          tickFormatter={(value: number) => formatNumber(value, 0)}
          label={{ value: `${x.label} (${x.unit})`, position: 'insideBottom', offset: -14, fill: INK.secondary, fontSize: 12 }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name={y.label}
          domain={yDomain}
          ticks={yScale.ticks}
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          width={44}
          tickFormatter={(value: number) => formatNumber(value, 0)}
        />
        <ZAxis range={[80, 80]} />
        <Tooltip cursor={false} content={renderTooltip} />
        {trend && (
          <ReferenceLine
            segment={[
              { x: xDomain[0], y: clamp(trend.intercept + trend.slope * xDomain[0]) },
              { x: xDomain[1], y: clamp(trend.intercept + trend.slope * xDomain[1]) },
            ]}
            stroke={INK.secondary}
            strokeWidth={1.5}
            ifOverflow="hidden"
          />
        )}
        <Scatter
          data={[...points]}
          shape={(props: { cx?: number; cy?: number; payload?: CorrelationPoint }) => (
            <Dot
              cx={props.cx}
              cy={props.cy}
              band={limits && props.payload ? classify(props.payload.y, limits) : undefined}
              small={points.length > SMALL_MARKS_FROM}
            />
          )}
          isAnimationActive={false}
        />
      </ScatterChart>
    </ResponsiveContainer>
  )
}

export function CorrelationTable({ correlation, x, y, limits }: Props) {
  return (
    <Table size="sm" hover className="tabular mb-0">
      <thead>
        <tr>
          <th scope="col">Location</th>
          <th scope="col">Time (UK)</th>
          <th scope="col" className="text-end">
            {x.label} ({x.unit})
          </th>
          <th scope="col" className="text-end">
            {y.label} ({y.unit})
          </th>
          {limits && <th scope="col">Level</th>}
        </tr>
      </thead>
      <tbody>
        {correlation.points.map((point) => (
          <tr key={`${point.sensorId}-${point.timestamp}`}>
            <td>{point.locationName}</td>
            <td>{formatDateTime(point.timestamp)}</td>
            <td className="text-end">{formatFixed(point.x, decimalsFor(x.code))}</td>
            <td className="text-end">{formatFixed(point.y, decimalsFor(y.code))}</td>
            {limits && (
              <td>
                <BandText band={classify(point.y, limits)} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
