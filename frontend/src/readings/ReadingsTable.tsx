import { Badge, Table } from 'react-bootstrap'
import type { BandLimits, HealthGuideView, MetricView, ReadingRow } from '../api/types'
import { BandBadge } from '../components/BandKey'
import { Icon } from '../components/Icon'
import { BAND_STYLE, classify, limitDecimals, limitsFor } from '../lib/bands'
import { decimalsFor, formatDateTime, formatFixed, humanise, shortLocation } from '../lib/format'
import { shortHeader } from './columns'

/** The graded columns and the limits that mark their cells. */
function gradedColumns(columns: readonly MetricView[], guide: HealthGuideView | undefined): ReadonlyArray<readonly [MetricView, BandLimits]> {
  return columns.flatMap((metric) => {
    const limits = limitsFor(guide, metric.code)
    return limits ? [[metric, limits] as const] : []
  })
}

export function ReadingsLegend({ columns, guide }: { readonly columns: readonly MetricView[]; readonly guide: HealthGuideView | undefined }) {
  const graded = gradedColumns(columns, guide)
  if (graded.length === 0) {
    return null
  }
  return (
    <ul className="band-legend list-unstyled px-3 pt-2" aria-label="Levels marked in the table">
      <li>
        <BandBadge band="WARNING" /> above the safe level
      </li>
      <li>
        <BandBadge band="HIGH" /> above the high level
      </li>
      {graded.map(([metric, limits]) => (
        <li key={metric.code} className="text-secondary">
          <strong className="text-body">{shortHeader(metric)}</strong> safe up to {formatFixed(limits.safeUpTo, limitDecimals(limits))}, high
          above {formatFixed(limits.warningUpTo, limitDecimals(limits))} {metric.unit}
        </li>
      ))}
    </ul>
  )
}

interface TableProps {
  /** Undefined while the first page loads. */
  readonly rows: readonly ReadingRow[] | undefined
  readonly columns: readonly MetricView[]
  /** The variable chosen in the filters; its column is highlighted. */
  readonly highlighted: string
  readonly guide: HealthGuideView | undefined
}

export function ReadingsTable({ rows, columns, highlighted, guide }: TableProps) {
  const limitsByMetric = new Map(gradedColumns(columns, guide).map(([metric, limits]) => [metric.code, limits]))

  return (
    <Table responsive size="sm" hover className="readings-table tabular align-middle mb-0">
      <thead>
        <tr>
          <th scope="col">
            Time (UK)
            <span className="reading-where small text-secondary fw-normal">and place</span>
          </th>
          <th scope="col" className="reading-place">
            Location
          </th>
          <th scope="col" className="reading-place">
            Status
          </th>
          {columns.map((metric) => (
            <th scope="col" className={`text-end${metric.code === highlighted ? ' column-chosen' : ''}`} key={metric.code} title={metric.label}>
              {shortHeader(metric)}
              <span className="d-block small text-secondary fw-normal">{metric.unit}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows?.map((row) => (
          <tr key={row.readingId}>
            <td className="text-nowrap">
              {formatDateTime(row.timestamp)}
              {/* On a phone the place folds in under the time, so the values sit beside it. */}
              <span className="reading-where">
                {shortLocation(row.locationName)}
                <span className="d-block small text-secondary fw-normal">
                  {row.sensorId}
                  {row.status !== 'OK' && (
                    <Badge bg="secondary-subtle" text="secondary-emphasis" className="border ms-1" title="The AQMesh pod asked for a calibration check">
                      <Icon name="tools" className="me-1" />
                      Check
                    </Badge>
                  )}
                </span>
              </span>
            </td>
            <td className="reading-place">
              <span className="d-block text-nowrap">{row.locationName}</span>
              <span className="small text-secondary">
                {row.sensorId} · {humanise(row.siteType)}
              </span>
            </td>
            <td className="reading-place">
              {row.status === 'OK' ? (
                <Badge bg="light" text="dark" className="border">
                  <Icon name="check2-circle" className="me-1" />
                  OK
                </Badge>
              ) : (
                <Badge bg="secondary-subtle" text="secondary-emphasis" className="border" title="The AQMesh pod asked for a calibration check">
                  <Icon name="tools" className="me-1" />
                  {row.status}
                </Badge>
              )}
            </td>
            {columns.map((metric) => (
              <ValueCell key={metric.code} row={row} metric={metric} limits={limitsByMetric.get(metric.code)} chosen={metric.code === highlighted} />
            ))}
          </tr>
        ))}
        {rows?.length === 0 && (
          <tr>
            <td colSpan={columns.length + 3} className="text-center text-secondary py-4">
              <Icon name="funnel" className="me-2" />
              No readings match the current search and filters.
            </td>
          </tr>
        )}
      </tbody>
    </Table>
  )
}

/** A value, tinted with Bootstrap's table colour for its level when it is above the safe level. */
function ValueCell({ row, metric, limits, chosen }: { readonly row: ReadingRow; readonly metric: MetricView; readonly limits?: BandLimits; readonly chosen: boolean }) {
  const value = row.values[metric.code]
  const band = limits && value !== undefined ? classify(value, limits) : undefined
  const marked = band !== undefined && band !== 'SAFE' ? BAND_STYLE[band] : undefined
  // No wrap, so a level's icon stays beside its value in a narrow column.
  const classes = ['text-end text-nowrap', marked && `table-${marked.variant}`, chosen && !marked && 'column-chosen'].filter(Boolean).join(' ')
  return (
    <td className={classes} title={marked ? `${marked.label}: above the ${band === 'HIGH' ? 'high' : 'safe'} level` : undefined}>
      {marked && (
        <>
          <Icon name={marked.icon} className={`text-${marked.variant} me-1`} />
          <span className="visually-hidden">{marked.label}: </span>
        </>
      )}
      {formatFixed(value, decimalsFor(metric.code))}
      {row.zeroFilled.includes(metric.code) && (
        <span className="zero-filled-mark" title="Zero-filled: the sensor sent a placeholder">
          <Icon name="0-circle" />
          <span className="visually-hidden"> (zero-filled)</span>
        </span>
      )}
    </td>
  )
}
