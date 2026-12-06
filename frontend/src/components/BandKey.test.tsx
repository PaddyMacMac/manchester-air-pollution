import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { METRICS } from '../api/demo/catalog'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import type { MetricView } from '../api/types'
import { limitsFor } from '../lib/bands'
import { BandBadge, BandIcon, BandLegend, BandText } from './BandKey'

const [WHO, DAQI] = HEALTH_GUIDES
const metric = (code: string): MetricView => METRICS.find((entry) => entry.code === code)!

describe('BandLegend', () => {
  it('lists the three levels with their ranges and the guide they come from', () => {
    render(<BandLegend metric={metric('NO2')} guide={WHO} limits={limitsFor(WHO, 'NO2')} />)

    const legend = screen.getByRole('list', { name: 'Health levels from WHO 2021 guidelines' })
    const items = within(legend).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Safeup to 25',
      'Warning25 to 50',
      'Highabove 50',
      'µg/m³, WHO 2021 guidelines (24-hour mean)',
    ])
  })

  it('follows the chosen guide', () => {
    render(<BandLegend metric={metric('PM2_5')} guide={DAQI} limits={limitsFor(DAQI, 'PM2_5')} counts={{ SAFE: 100, WARNING: 0, HIGH: 0 }} />)

    const legend = screen.getByRole('list', { name: 'Health levels from UK Daily Air Quality Index' })
    expect(legend).toHaveTextContent('up to 35')
    expect(legend).toHaveTextContent('35 to 53')
    expect(legend).toHaveTextContent('above 53')
    expect(within(legend).getByText('(100)')).toBeInTheDocument()
  })

  it('says so when the guide does not grade the variable', () => {
    render(<BandLegend metric={metric('CO')} guide={DAQI} limits={limitsFor(DAQI, 'CO')} />)

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.getByText(/Carbon monoxide has no health levels in this guide/)).toBeInTheDocument()
  })
})

describe('band labels', () => {
  it('never rely on colour alone', () => {
    const { container } = render(
      <>
        <BandBadge band="HIGH" />
        <BandIcon band="WARNING" />
        <BandText band="SAFE" />
      </>,
    )

    expect(screen.getByText('High')).toHaveClass('badge', 'band-badge', 'bg-danger-subtle', 'text-danger-emphasis')
    expect(screen.getByText('Warning')).toHaveClass('visually-hidden')
    expect(screen.getByTitle('Warning')).toBeInTheDocument()
    expect(screen.getByText('Safe')).toHaveClass('band-text')
    expect(container.querySelectorAll('i.bi[aria-hidden="true"]')).toHaveLength(3)
  })
})
