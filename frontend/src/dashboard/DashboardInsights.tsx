import type { ReactNode } from 'react'
import type { BandLimits, HourlyProfilePoint, LocationStatistics, MetricView, Overview } from '../api/types'
import { Icon, IconChip } from '../components/Icon'
import { BAND_STYLE, classify } from '../lib/bands'
import { NEUTRAL_SERIES } from '../lib/colors'
import { decimalsFor, formatFixed, formatMeasure, shortLocation } from '../lib/format'
import { dailyRhythm, gaugePosition, gaugeScale, locationRange } from './insights'

interface Props {
  readonly overview: Overview
  readonly hourly: readonly HourlyProfilePoint[]
  readonly locations: readonly LocationStatistics[]
  readonly metric: MetricView
  readonly limits: BandLimits | undefined
}

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** Colour for a value: its health level's colour, or the neutral series colour for ungraded variables. */
const toneOf = (value: number, limits: BandLimits | undefined) => (limits ? BAND_STYLE[classify(value, limits)].color : NEUTRAL_SERIES)

/** Three infographics that answer "how bad, when, and where" for the chosen variable and filters. */
export function DashboardInsights({ overview, hourly, locations, metric, limits }: Props) {
  const decimals = decimalsFor(metric.code)
  const average = overview.statistics.average
  const peak = overview.statistics.peak
  const rhythm = dailyRhythm(hourly, limits)
  const range = locationRange(locations)
  if (average === null && !rhythm && !range) {
    return null
  }

  return (
    <section className="insights-grid mb-4" aria-label={`${metric.label} at a glance`}>
      {average !== null && (
        <InsightCard icon="speedometer2" title="How the average compares" subtitle={limits ? `${metric.unit} · against the health levels` : metric.unit}>
          {limits ? (
            <LevelGauge average={average} peak={peak?.value} limits={limits} unit={metric.unit} decimals={decimals} />
          ) : (
            <p className="insight-figure">
              {formatMeasure(average, metric.unit, decimals)}
              <span className="insight-caption">on average; this variable has no health levels</span>
            </p>
          )}
        </InsightCard>
      )}
      {rhythm && (
        <InsightCard icon="sunrise" title="Daily rhythm" subtitle="average by hour of day, all sites · UK time">
          <figure
            className="rhythm-bars"
            role="img"
            aria-label={`Highest around ${hourLabel(rhythm.worst.hour)}, lowest around ${hourLabel(rhythm.cleanest.hour)}`}
          >
            {rhythm.hours.map((hour) => (
              <span
                key={hour.hour}
                className={`rhythm-bar${hour === rhythm.worst ? ' is-worst' : ''}${hour === rhythm.cleanest ? ' is-cleanest' : ''}`}
                style={{ height: `${Math.max(8, (hour.average / rhythm.worst.average) * 100)}%`, background: toneOf(hour.average, limits) }}
                title={`${hourLabel(hour.hour)}: ${formatMeasure(hour.average, metric.unit, decimals)}`}
              />
            ))}
          </figure>
          <div className="rhythm-axis" aria-hidden="true">
            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>23</span>
          </div>
          <dl className="insight-facts">
            <InsightFact icon="arrow-up-circle-fill" tone="text-danger" label={`Highest around ${hourLabel(rhythm.worst.hour)}`}>
              {formatMeasure(rhythm.worst.average, metric.unit, decimals)}
            </InsightFact>
            <InsightFact icon="arrow-down-circle-fill" tone="text-success" label={`Lowest around ${hourLabel(rhythm.cleanest.hour)}`}>
              {formatMeasure(rhythm.cleanest.average, metric.unit, decimals)}
            </InsightFact>
          </dl>
        </InsightCard>
      )}
      {range && (
        <InsightCard icon="geo-alt" title="Highest and lowest locations" subtitle={`average over the period · ${metric.unit}`}>
          <figure
            className="location-duel"
            role="img"
            aria-label={`${range.highest.locationName} highest, ${range.lowest.locationName} lowest`}
          >
            {[range.highest, range.lowest].map((location) => (
              <div key={location.sensorId} className="duel-row">
                <span className="duel-name" title={location.locationName}>
                  {shortLocation(location.locationName)}
                </span>
                <span className="duel-track">
                  <span
                    className="duel-fill"
                    style={{ width: `${Math.max(6, (location.average / range.highest.average) * 100)}%`, background: toneOf(location.average, limits) }}
                  />
                </span>
                <span className="duel-value">{formatFixed(location.average, decimals)}</span>
              </div>
            ))}
          </figure>
          <p className="insight-caption mb-0">
            {range.ratio !== undefined && range.highest !== range.lowest ? (
              <>
                <strong>{shortLocation(range.highest.locationName)}</strong> averages {formatFixed(range.ratio, 1)}× the level at{' '}
                {shortLocation(range.lowest.locationName)}.
              </>
            ) : (
              'One location matches the current filters.'
            )}
          </p>
        </InsightCard>
      )}
    </section>
  )
}

function InsightCard({ icon, title, subtitle, children }: { readonly icon: string; readonly title: string; readonly subtitle: string; readonly children: ReactNode }) {
  return (
    <article className="card insight-card">
      <div className="card-body">
        <div className="heading-row mb-3">
          <IconChip name={icon} />
          <div className="heading-text">
            <h3 className="panel-title">{title}</h3>
            <p className="panel-subtitle">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </article>
  )
}

function InsightFact({ icon, tone, label, children }: { readonly icon: string; readonly tone: string; readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="insight-fact">
      <dt>
        <Icon name={icon} className={`${tone} me-1`} />
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

interface GaugeProps {
  readonly average: number
  readonly peak: number | undefined
  readonly limits: BandLimits
  readonly unit: string
  readonly decimals: number
}

/** Safe, warning and high as coloured zones on one scale, with the average and the peak marked on it. */
function LevelGauge({ average, peak, limits, unit, decimals }: GaugeProps) {
  const scale = gaugeScale(limits, peak === undefined ? [average] : [average, peak])
  const band = classify(average, limits)
  const percent = (share: number) => `${(share * 100).toFixed(2)}%`
  return (
    <>
      <p className="insight-figure">
        {formatMeasure(average, unit, decimals)}
        <span className={`insight-caption text-${BAND_STYLE[band].variant}-emphasis`}>
          <Icon name={BAND_STYLE[band].icon} className={`text-${BAND_STYLE[band].variant} me-1`} />
          {BAND_STYLE[band].label} on average
        </span>
      </p>
      <figure
        className="level-gauge"
        role="img"
        aria-label={`Average ${formatFixed(average, decimals)} ${unit}${peak === undefined ? '' : `, peak ${formatFixed(peak, decimals)}`}; safe up to ${limits.safeUpTo}, high above ${limits.warningUpTo}`}
      >
        <span className="gauge-track">
          <span className="gauge-zone" style={{ width: percent(scale.safeEnd), background: BAND_STYLE.SAFE.color }} />
          <span className="gauge-zone" style={{ width: percent(scale.warningEnd - scale.safeEnd), background: BAND_STYLE.WARNING.color }} />
          <span className="gauge-zone" style={{ flex: 1, background: BAND_STYLE.HIGH.color }} />
        </span>
        <span className="gauge-marker gauge-average" style={{ left: percent(gaugePosition(average, scale)) }}>
          <span className="gauge-marker-label">avg</span>
        </span>
        {peak !== undefined && (
          <span className="gauge-marker gauge-peak" style={{ left: percent(gaugePosition(peak, scale)) }}>
            <span className="gauge-marker-label">peak</span>
          </span>
        )}
        <span className="gauge-ticks" aria-hidden="true">
          <span style={{ left: '0%' }}>0</span>
          <span style={{ left: percent(scale.safeEnd) }}>{limits.safeUpTo}</span>
          <span style={{ left: percent(scale.warningEnd) }}>{limits.warningUpTo}</span>
          <span style={{ left: '100%' }}>{scale.max}</span>
        </span>
      </figure>
    </>
  )
}
