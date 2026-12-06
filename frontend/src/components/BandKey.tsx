import { Badge } from 'react-bootstrap'
import type { BandLimits, HealthBand, HealthGuideView, MetricView } from '../api/types'
import { BAND_GLYPH, BAND_STYLE, BANDS, bandRange, limitDecimals } from '../lib/bands'
import { Icon } from './Icon'

/** A band as a Bootstrap badge with its icon: "✓ Safe". */
export function BandBadge({ band, className }: { readonly band: HealthBand; readonly className?: string }) {
  const { variant, icon, label } = BAND_STYLE[band]
  return (
    <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`} className={`band-badge border border-${variant}-subtle ${className ?? ''}`}>
      <Icon name={icon} className="me-1" />
      {label}
    </Badge>
  )
}

/** The band's icon in its colour, named for screen readers. */
export function BandIcon({ band }: { readonly band: HealthBand }) {
  const { variant, icon, label } = BAND_STYLE[band]
  return (
    <span className={`text-${variant}`} title={label}>
      <Icon name={icon} />
      <span className="visually-hidden">{label}</span>
    </span>
  )
}

/** Icon and label, for table cells: "⚠ Warning". */
export function BandText({ band }: { readonly band: HealthBand }) {
  const { variant, icon, label } = BAND_STYLE[band]
  return (
    <span className={`band-text text-${variant}-emphasis`}>
      <Icon name={icon} className={`text-${variant} me-1`} />
      {label}
    </span>
  )
}

/** The band icon drawn inside an SVG chart, from the icon font. */
export function BandGlyph({ band, x, y, size = 12 }: { readonly band: HealthBand; readonly x: number; readonly y: number; readonly size?: number }) {
  return (
    <text x={x} y={y} fontFamily="bootstrap-icons" fontSize={size} fill={BAND_STYLE[band].color} dominantBaseline="central" aria-hidden="true">
      {BAND_GLYPH[band]}
    </text>
  )
}

interface LegendProps {
  readonly metric: MetricView
  readonly guide: HealthGuideView | undefined
  readonly limits: BandLimits | undefined
  /** Optional count per band, e.g. how many points of a scatter fall in each. */
  readonly counts?: Readonly<Record<HealthBand, number>>
}

/** What the colours in a chart mean: the three levels with their ranges, or a note that there are none. */
export function BandLegend({ metric, guide, limits, counts }: LegendProps) {
  if (!limits || !guide) {
    return (
      <p className="band-legend text-secondary">
        <Icon name="info-circle" className="me-1" />
        {metric.label} has no health levels in this guide, so the colour only shows the value.
      </p>
    )
  }
  const decimals = limitDecimals(limits)
  return (
    <ul className="band-legend list-unstyled" aria-label={`Health levels from ${guide.label}`}>
      {BANDS.map((band) => (
        <li key={band}>
          <Icon name={BAND_STYLE[band].icon} className={`text-${BAND_STYLE[band].variant}`} />
          <strong>{BAND_STYLE[band].label}</strong>
          <span>{bandRange(band, limits, decimals)}</span>
          {counts && <span className="text-secondary">({counts[band]})</span>}
        </li>
      ))}
      <li className="text-secondary">
        {metric.unit}, {guide.label} ({limits.averaging})
      </li>
    </ul>
  )
}
