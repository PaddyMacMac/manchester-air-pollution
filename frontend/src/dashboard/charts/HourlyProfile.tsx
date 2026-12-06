import { Table } from 'react-bootstrap'
import { useState } from 'react'
import type { BandLimits, HourlyProfilePoint, MetricView } from '../../api/types'
import { BAND_STYLE, classify } from '../../lib/bands'
import { inkOnSequential, sequentialColor } from '../../lib/colors'
import { decimalsFor, formatFixed, formatMeasure, humanise } from '../../lib/format'
import { BandText } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { Icon } from '../../components/Icon'
import { TooltipCard } from './TooltipCard'

interface Props {
  readonly points: readonly HourlyProfilePoint[]
  readonly metric: MetricView
  /** Health limits of the metric, when the chosen guide grades it. */
  readonly limits?: BandLimits
}

/** UK air-quality site classes, busiest first. */
const SITE_TYPE_ORDER = [
  'kerbside',
  'urban_roadside',
  'urban_centre',
  'suburban_roadside',
  'urban_industrial',
  'urban_background',
  'suburban_background',
  'rural_background',
]

const rank = (siteType: string) => {
  const index = SITE_TYPE_ORDER.indexOf(siteType)
  return index >= 0 ? index : SITE_TYPE_ORDER.length
}

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

interface Active {
  readonly point: HourlyProfilePoint
  readonly left: number
  readonly top: number
}

/**
 * Average by hour of day for each site type as a grid: one row per site type, one cell per hour.
 * Cells take the colour of their health band (or a blue shade when the variable has no bands) and
 * print the value, so rush hours and busy roads stand out without a legend lookup.
 */
export function HourlyProfile({ points, metric, limits }: Props) {
  const [active, setActive] = useState<Active | null>(null)
  if (points.length === 0) {
    return <EmptyChart />
  }
  const siteTypes = [...new Set(points.map((point) => point.siteType))].sort((a, b) => rank(a) - rank(b))
  const firstHour = Math.min(...points.map((point) => point.hourOfDay))
  const lastHour = Math.max(...points.map((point) => point.hourOfDay))
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, index) => firstHour + index)
  const cells = new Map(points.map((point) => [`${point.siteType}|${point.hourOfDay}`, point]))
  const values = points.map((point) => point.average)
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const decimals = decimalsFor(metric.code)
  const cellDecimals = Math.max(0, decimals - 1)

  const fill = (value: number) => {
    if (limits) {
      const style = BAND_STYLE[classify(value, limits)]
      return { background: style.color, color: style.onColor }
    }
    const shade = sequentialColor(value, minValue, maxValue)
    return { background: shade, color: inkOnSequential(shade) }
  }

  return (
    <div className="hour-grid-wrap" onMouseLeave={() => setActive(null)}>
      <div className="table-responsive">
        <table className="hour-grid" aria-label={`${metric.label} by hour of day and site type (${metric.unit})`}>
          <thead>
            <tr>
              <th scope="col" className="hour-grid-corner">
                Site type
              </th>
              {hours.map((hour) => (
                <th scope="col" key={hour} className="hour-grid-hour">
                  {String(hour).padStart(2, '0')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {siteTypes.map((siteType) => (
              <tr key={siteType}>
                <th scope="row" className="hour-grid-site">
                  {humanise(siteType)}
                </th>
                {hours.map((hour) => {
                  const point = cells.get(`${siteType}|${hour}`)
                  if (!point) {
                    return (
                      <td key={hour} className="hour-grid-empty" title="No readings">
                        <span className="visually-hidden">No readings</span>
                      </td>
                    )
                  }
                  const band = limits && classify(point.average, limits)
                  return (
                    <td key={hour} className="hour-grid-cell">
                      <button
                        type="button"
                        className="hour-grid-value"
                        style={fill(point.average)}
                        aria-label={`${humanise(siteType)}, ${hourLabel(hour)}: ${formatMeasure(point.average, metric.unit, decimals)}${band ? `, ${BAND_STYLE[band].label}` : ''}`}
                        onMouseEnter={(event) => showTip(event.currentTarget, point, setActive)}
                        onFocus={(event) => showTip(event.currentTarget, point, setActive)}
                        onBlur={() => setActive(null)}
                      >
                        {formatFixed(point.average, cellDecimals)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hour-grid-note">
        <Icon name="clock" />
        Hour of day in UK time, {hourLabel(firstHour)}–{hourLabel(lastHour).replace(':00', ':59')}; empty cells had no readings.
      </p>
      {active && (
        <div className="map-tooltip" style={{ left: active.left, top: active.top }}>
          <TooltipCard
            heading={`${humanise(active.point.siteType)}, ${hourLabel(active.point.hourOfDay)}–${String(active.point.hourOfDay).padStart(2, '0')}:59`}
            rows={[
              {
                key: 'avg',
                label: 'average',
                value: formatMeasure(active.point.average, metric.unit, decimals),
                band: limits && classify(active.point.average, limits),
              },
            ]}
            note={`${active.point.samples} ${active.point.samples === 1 ? 'reading' : 'readings'}`}
          />
        </div>
      )}
    </div>
  )
}

function showTip(cell: HTMLElement, point: HourlyProfilePoint, setActive: (active: Active) => void) {
  const wrap = cell.closest('.hour-grid-wrap')
  if (!wrap) return
  const cellBox = cell.getBoundingClientRect()
  const wrapBox = wrap.getBoundingClientRect()
  setActive({ point, left: cellBox.left - wrapBox.left + cellBox.width / 2, top: cellBox.top - wrapBox.top + 6 })
}

export function HourlyProfileTable({ points, metric, limits }: Props) {
  return (
    <Table size="sm" hover className="tabular mb-0">
      <thead>
        <tr>
          <th scope="col">Site type</th>
          <th scope="col">Hour (UK)</th>
          <th scope="col" className="text-end">
            Average ({metric.unit})
          </th>
          {limits && <th scope="col">Level</th>}
          <th scope="col" className="text-end">
            Readings
          </th>
        </tr>
      </thead>
      <tbody>
        {[...points]
          .sort((a, b) => rank(a.siteType) - rank(b.siteType) || a.hourOfDay - b.hourOfDay)
          .map((point) => (
            <tr key={`${point.siteType}-${point.hourOfDay}`}>
              <td>{humanise(point.siteType)}</td>
              <td>{hourLabel(point.hourOfDay)}</td>
              <td className="text-end">{formatFixed(point.average, decimalsFor(metric.code) + 1)}</td>
              {limits && (
                <td>
                  <BandText band={classify(point.average, limits)} />
                </td>
              )}
              <td className="text-end">{point.samples}</td>
            </tr>
          ))}
      </tbody>
    </Table>
  )
}
