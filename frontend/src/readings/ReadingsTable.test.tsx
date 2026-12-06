import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { METRICS } from '../api/demo/catalog'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import type { ReadingRow } from '../api/types'
import { readingColumns } from './columns'
import { ReadingsTable } from './ReadingsTable'

const [WHO] = HEALTH_GUIDES

const row = (readingId: string, values: Record<string, number>, status: ReadingRow['status'] = 'OK'): ReadingRow => ({
  readingId,
  sensorId: 'MCR-007',
  locationName: 'Princess Road / Moss Side',
  siteType: 'urban_roadside',
  timestamp: '2026-12-02T08:14:00Z',
  status,
  values,
  zeroFilled: values.O3 === 0 ? ['O3'] : [],
})

describe('readingColumns', () => {
  it('puts the chosen variable first', () => {
    expect(readingColumns(METRICS, 'PM2_5').slice(0, 3).map((metric) => metric.code)).toEqual(['PM2_5', 'NO2', 'NOX'])
    expect(readingColumns(METRICS, 'WIND_SPEED')[0]?.code).toBe('WIND_SPEED')
  })
})

describe('ReadingsTable', () => {
  it('marks values above the safe level with Bootstrap table colours and a named icon', () => {
    render(
      <ReadingsTable
        rows={[row('r1', { NO2: 50.3, O3: 0 }, 'CHECK_CAL')]}
        columns={readingColumns(METRICS, 'NO2')}
        highlighted="NO2"
        guide={WHO}
      />,
    )
    const high = screen.getByTitle('High: above the high level')
    expect(high).toHaveClass('table-danger')
    expect(high).toHaveTextContent('High: 50.3')
    expect(screen.getByText('CHECK_CAL')).toBeInTheDocument()
    expect(screen.getByText('(zero-filled)', { exact: false })).toBeInTheDocument()
  })

  it('says when nothing matches', () => {
    render(<ReadingsTable rows={[]} columns={readingColumns(METRICS, 'NO2')} highlighted="NO2" guide={WHO} />)
    const table = screen.getByRole('table')
    expect(within(table).getByText('No readings match the current search and filters.')).toBeInTheDocument()
  })
})
