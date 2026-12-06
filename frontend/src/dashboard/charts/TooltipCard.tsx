import type { HealthBand } from '../../api/types'
import { BandBadge } from '../../components/BandKey'

export interface TooltipRow {
  readonly key: string
  readonly label: string
  readonly value: string
  /** Series colour shown as a short line key; omitted for single-series charts. */
  readonly color?: string
  /** Health level of the value, shown as an icon and words. */
  readonly band?: HealthBand
}

/** Tooltip body: values lead (strong), names follow, then the health level when there is one. */
export function TooltipCard({ heading, rows, note }: { readonly heading: string; readonly rows: readonly TooltipRow[]; readonly note?: string }) {
  return (
    <div className="chart-tooltip" role="status">
      <div className="chart-tooltip-heading">{heading}</div>
      {rows.map((row) => (
        <div key={row.key} className="chart-tooltip-row">
          {row.color && <span className="chart-tooltip-key" style={{ background: row.color }} aria-hidden="true" />}
          <strong className="chart-tooltip-value">{row.value}</strong>
          <span className="chart-tooltip-label">{row.label}</span>
          {row.band && <BandBadge band={row.band} className="ms-auto" />}
        </div>
      ))}
      {note && <div className="chart-tooltip-note">{note}</div>}
    </div>
  )
}
