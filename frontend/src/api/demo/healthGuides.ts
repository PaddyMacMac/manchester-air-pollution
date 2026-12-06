import { classify } from '../../lib/bands'
import type { BandSummary, HealthGuideView } from '../types'

/** Mirror of the backend's HealthGuide enum (airquality module), for demo builds. */
export const HEALTH_GUIDES: readonly HealthGuideView[] = [
  {
    code: 'WHO_2021',
    label: 'WHO 2021 guidelines',
    description: 'Safe up to the WHO short-term guideline level, high above the interim target nearest to it.',
    sourceUrl: 'https://www.who.int/publications/i/item/9789240034228',
    bands: [
      { metric: 'O3', safeUpTo: 100, warningUpTo: 120, averaging: '8-hour mean' },
      { metric: 'NO2', safeUpTo: 25, warningUpTo: 50, averaging: '24-hour mean' },
      { metric: 'CO', safeUpTo: 4, warningUpTo: 7, averaging: '24-hour mean' },
      { metric: 'PM2_5', safeUpTo: 15, warningUpTo: 25, averaging: '24-hour mean' },
      { metric: 'PM10', safeUpTo: 45, warningUpTo: 50, averaging: '24-hour mean' },
    ],
  },
  {
    code: 'UK_DAQI',
    label: 'UK Daily Air Quality Index',
    description: 'Safe is the DAQI Low band, warning is Moderate, high is High or Very high.',
    sourceUrl:
      'https://www.gov.uk/government/publications/health-effects-of-air-pollution/pollutant-concentrations-for-the-daily-air-quality-index-daqi',
    bands: [
      { metric: 'O3', safeUpTo: 100, warningUpTo: 160, averaging: '8-hour running mean' },
      { metric: 'NO2', safeUpTo: 200, warningUpTo: 400, averaging: '1-hour mean' },
      { metric: 'PM2_5', safeUpTo: 35, warningUpTo: 53, averaging: '24-hour mean' },
      { metric: 'PM10', safeUpTo: 50, warningUpTo: 75, averaging: '24-hour mean' },
    ],
  },
]

/** Samples per band, as the overview endpoint counts them; null when the guide does not grade the metric. */
export function bandCounts(guideCode: string, metric: string, values: readonly number[]): BandSummary | null {
  const band = HEALTH_GUIDES.find((guide) => guide.code === guideCode)?.bands.find((entry) => entry.metric === metric)
  if (!band) {
    return null
  }
  const limits = { safeUpTo: band.safeUpTo, warningUpTo: band.warningUpTo, averaging: band.averaging }
  const counts = { SAFE: 0, WARNING: 0, HIGH: 0 }
  values.forEach((value) => {
    counts[classify(value, limits)] += 1
  })
  return { guide: guideCode, limits, safe: counts.SAFE, warning: counts.WARNING, high: counts.HIGH }
}
