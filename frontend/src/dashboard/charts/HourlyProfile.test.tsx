import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { METRICS } from '../../api/demo/catalog'
import { HEALTH_GUIDES } from '../../api/demo/healthGuides'
import type { HourlyProfilePoint, MetricView } from '../../api/types'
import { BAND_STYLE, limitsFor } from '../../lib/bands'
import { HourlyProfile } from './HourlyProfile'

const metric = (code: string): MetricView => METRICS.find((entry) => entry.code === code)!
const WHO_NO2 = limitsFor(HEALTH_GUIDES[0], 'NO2')

const point = (siteType: string, hourOfDay: number, average: number, samples = 3): HourlyProfilePoint => ({
  siteType,
  hourOfDay,
  average,
  samples,
})

/** Kerbside has no 08:00 readings, so that cell stays empty. */
const POINTS = [point('urban_background', 7, 20), point('urban_background', 8, 26), point('kerbside', 7, 55, 1), point('kerbside', 9, 30)]

describe('HourlyProfile', () => {
  it('draws one row per site type, busiest first, and one column per hour', () => {
    render(<HourlyProfile points={POINTS} metric={metric('NO2')} limits={WHO_NO2} />)

    expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Kerbside', 'Urban background'])
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Site type', '07', '08', '09'])
    expect(screen.getAllByText('No readings')).toHaveLength(2)
  })

  it('colours and names each cell by its health level', () => {
    render(<HourlyProfile points={POINTS} metric={metric('NO2')} limits={WHO_NO2} />)

    const high = screen.getByRole('button', { name: 'Kerbside, 07:00: 55.0 µg/m³, High' })
    expect(high).toHaveTextContent('55')
    expect(high).toHaveStyle({ backgroundColor: BAND_STYLE.HIGH.color })
    expect(screen.getByRole('button', { name: 'Urban background, 07:00: 20.0 µg/m³, Safe' })).toHaveStyle({
      backgroundColor: BAND_STYLE.SAFE.color,
    })
    expect(screen.getByRole('button', { name: 'Urban background, 08:00: 26.0 µg/m³, Warning' })).toHaveStyle({
      backgroundColor: BAND_STYLE.WARNING.color,
    })
  })

  it('shows the value and its level on hover', async () => {
    render(<HourlyProfile points={POINTS} metric={metric('NO2')} limits={WHO_NO2} />)

    await userEvent.hover(screen.getByRole('button', { name: /Kerbside, 07:00/ }))
    const tooltip = screen.getByRole('status')
    expect(tooltip).toHaveTextContent('Kerbside, 07:00–07:59')
    expect(tooltip).toHaveTextContent('55.0 µg/m³')
    expect(tooltip).toHaveTextContent('High')
    expect(tooltip).toHaveTextContent('1 reading')
  })

  it('leaves the level out for variables without one', () => {
    const traffic = POINTS.map((entry) => ({ ...entry, average: entry.average * 4 }))
    render(<HourlyProfile points={traffic} metric={metric('VEHICLE_COUNT')} />)

    expect(screen.getByRole('button', { name: 'Kerbside, 07:00: 220 vehicles' })).toHaveTextContent('220')
  })

  it('explains an empty selection', () => {
    render(<HourlyProfile points={[]} metric={metric('NO2')} limits={WHO_NO2} />)

    expect(screen.getByText('No readings match the current filters.')).toBeInTheDocument()
  })
})
