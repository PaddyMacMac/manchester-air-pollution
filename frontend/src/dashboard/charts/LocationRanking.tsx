import { Table } from 'react-bootstrap'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts'
import type { BandLimits, LocationStatistics, MetricView } from '../../api/types'
import { BAND_STYLE, classify, limitDecimals, limitLines, visibleLimits } from '../../lib/bands'
import { INK, NEUTRAL_SERIES } from '../../lib/colors'
import { decimalsFor, formatDateTime, formatFixed, formatMeasure, formatNumber, humanise, shortLocation } from '../../lib/format'
import { niceScale } from '../../lib/scales'
import { BandGlyph, BandText } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { AXIS_LINE, AXIS_TICK, GRID } from './axis'
import { TooltipCard } from './TooltipCard'

interface Props {
  readonly locations: readonly LocationStatistics[]
  readonly metric: MetricView
  readonly limits?: BandLimits
}

const ROW_HEIGHT = 34

interface EndLabelProps {
  readonly x?: number | string
  readonly y?: number | string
  readonly width?: number | string
  readonly height?: number | string
  readonly index?: number
}

/**
 * Average per location, ranked. Each bar takes the colour of its health band and ends with the
 * band's icon; dashed lines mark the safe and high levels.
 */
export function LocationRanking({ locations, metric, limits }: Props) {
  if (locations.length === 0) {
    return <EmptyChart />
  }
  const data = locations.map((location) => ({
    ...location,
    label: shortLocation(location.locationName),
    band: limits && classify(location.average, limits),
  }))
  const decimals = decimalsFor(metric.code)
  const averages = data.map((location) => location.average)
  // Bars always grow from zero; only the far end of the axis is rounded.
  const scale = niceScale([0, ...averages, ...visibleLimits(limits, Math.max(...averages))])
  const negative = scale.domain[1] <= 0

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    const location = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined
    if (!location) return null
    return (
      <TooltipCard
        heading={location.locationName}
        rows={[
          { key: 'avg', label: 'average', value: formatMeasure(location.average, metric.unit, decimals), band: location.band },
          {
            key: 'max',
            label: 'highest',
            value: formatMeasure(location.maximum, metric.unit, decimals),
            band: limits && classify(location.maximum, limits),
          },
          { key: 'min', label: 'lowest', value: formatMeasure(location.minimum, metric.unit, decimals) },
        ]}
        note={`${humanise(location.siteType)} · ${location.samples} readings`}
      />
    )
  }

  const renderEndLabel = ({ x, y, width, height, index }: EndLabelProps) => {
    const location = index === undefined ? undefined : data[index]
    if (!location) return null
    const end = Number(x) + Number(width)
    const middle = Number(y) + Number(height) / 2
    const text = formatFixed(location.average, decimals)
    const textX = negative ? end - 6 : end + 6
    return (
      <g>
        <text
          x={textX}
          y={middle}
          dominantBaseline="central"
          textAnchor={negative ? 'end' : 'start'}
          fontSize={11}
          fill={INK.secondary}
          stroke={INK.surface}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {text}
        </text>
        {location.band && !negative && <BandGlyph band={location.band} x={textX + text.length * 6.4 + 4} y={middle} size={11} />}
      </g>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={data.length * ROW_HEIGHT + 46}>
      <BarChart data={data} layout="vertical" margin={{ top: 14, right: 62, bottom: 0, left: 4 }} barCategoryGap={2}>
        <CartesianGrid {...GRID} vertical horizontal={false} />
        <XAxis
          type="number"
          domain={scale.domain}
          ticks={scale.ticks}
          tick={AXIS_TICK}
          axisLine={AXIS_LINE}
          tickLine={false}
          tickFormatter={(value: number) => formatNumber(value, 0)}
        />
        <YAxis type="category" dataKey="label" width={150} tick={{ ...AXIS_TICK, fill: INK.primary }} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: 'rgba(43, 125, 60, 0.06)' }} content={renderTooltip} />
        {limits &&
          limitLines(limits, scale.domain).map((line) => (
            <ReferenceLine
              key={line.value}
              x={line.value}
              stroke={BAND_STYLE[line.band].color}
              strokeDasharray="4 3"
              strokeWidth={1.5}
              label={{
                value: formatFixed(line.value, limitDecimals(limits)),
                position: 'top',
                fill: BAND_STYLE[line.band].ink,
                fontSize: 10,
              }}
            />
          ))}
        <Bar
          dataKey="average"
          barSize={18}
          radius={negative ? [4, 0, 0, 4] : [0, 4, 4, 0]}
          isAnimationActive={false}
        >
          {data.map((location) => (
            <Cell key={location.sensorId} fill={location.band ? BAND_STYLE[location.band].color : NEUTRAL_SERIES} />
          ))}
          <LabelList dataKey="average" content={renderEndLabel} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function LocationTable({ locations, metric, limits }: Props) {
  return (
    <Table size="sm" hover className="tabular mb-0">
      <thead>
        <tr>
          <th scope="col">Location</th>
          <th scope="col">Site type</th>
          <th scope="col" className="text-end">
            Average ({metric.unit})
          </th>
          {limits && <th scope="col">Level</th>}
          <th scope="col" className="text-end">
            Lowest
          </th>
          <th scope="col" className="text-end">
            Highest
          </th>
          <th scope="col" className="text-end">
            Readings
          </th>
          <th scope="col" className="text-end">
            Latest
          </th>
          {limits && <th scope="col">Latest level</th>}
          <th scope="col">Latest at (UK)</th>
        </tr>
      </thead>
      <tbody>
        {locations.map((location) => (
          <tr key={location.sensorId}>
            <td>{location.locationName}</td>
            <td>{humanise(location.siteType)}</td>
            <td className="text-end">{formatFixed(location.average, decimalsFor(metric.code) + 1)}</td>
            {limits && (
              <td>
                <BandText band={classify(location.average, limits)} />
              </td>
            )}
            <td className="text-end">{formatFixed(location.minimum, decimalsFor(metric.code))}</td>
            <td className="text-end">{formatFixed(location.maximum, decimalsFor(metric.code))}</td>
            <td className="text-end">{location.samples}</td>
            <td className="text-end">{formatFixed(location.latestValue, decimalsFor(metric.code))}</td>
            {limits && (
              <td>
                <BandText band={classify(location.latestValue, limits)} />
              </td>
            )}
            <td className="text-nowrap">{formatDateTime(location.latestAt)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
