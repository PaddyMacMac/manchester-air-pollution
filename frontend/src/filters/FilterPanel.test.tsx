import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { METRICS } from '../api/demo/catalog'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import type { SensorSummary } from '../api/types'
import type { Catalog } from '../dashboard/useCatalog'
import { FilterPanel } from './FilterPanel'
import { DEFAULT_SETTINGS, type FilterSettings } from './settings'

const sensor = (sensorId: string, locationName: string): SensorSummary => ({
  sensorId,
  locationName,
  siteType: 'urban_roadside',
  latitude: 53.47,
  longitude: -2.24,
  readingCount: 10,
  firstReading: '2026-12-02T06:06:05Z',
  lastReading: '2026-12-02T21:10:59Z',
})

const CATALOG: Catalog = {
  metrics: METRICS,
  guides: HEALTH_GUIDES,
  sensors: [sensor('MCR-002', 'Piccadilly Gardens'), sensor('MCR-007', 'Princess Road / Moss Side')],
}

function renderPanel(settings: FilterSettings = DEFAULT_SETTINGS, page: 'dashboard' | 'readings' = 'dashboard') {
  const onChange = vi.fn()
  render(<FilterPanel settings={settings} onChange={onChange} catalog={CATALOG} page={page} />)
  return onChange
}

describe('FilterPanel', () => {
  it('prefills the dates with the first and last reading, in UK time', () => {
    renderPanel()
    expect(screen.getByLabelText('From (UK time)')).toHaveValue('2026-12-02T06:06')
    expect(screen.getByLabelText('To (UK time)')).toHaveValue('2026-12-02T21:10')
    expect(screen.getByRole('button', { name: 'All data' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('applies a quick date range', async () => {
    const onChange = renderPanel()
    await userEvent.click(screen.getByRole('button', { name: '24 hours' }))
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, from: '2026-12-01T21:10', to: '' })
  })

  it('searches the prefilled locations and narrows to the matches', async () => {
    const onChange = renderPanel()
    await userEvent.click(screen.getByRole('button', { name: /All locations \(2\)/ }))
    const list = screen.getByRole('group', { name: 'Locations' })
    expect(within(list).getAllByRole('checkbox')).toHaveLength(2)

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search locations' }), 'princess')
    expect(within(list).getAllByRole('checkbox')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: /Only these 1/ }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, sensorIds: ['MCR-007'] })
  })

  it('clears the location search with Escape, then closes the list', async () => {
    renderPanel()
    const toggle = screen.getByRole('button', { name: /All locations \(2\)/ })
    await userEvent.click(toggle)
    const search = screen.getByRole('searchbox', { name: 'Search locations' })
    const menu = search.closest('.dropdown-menu')
    await userEvent.type(search, 'princess')

    await userEvent.keyboard('{Escape}')
    expect(search).toHaveValue('')
    expect(menu).toHaveClass('show')

    await userEvent.keyboard('{Escape}')
    expect(menu).not.toHaveClass('show')
    expect(toggle).toHaveFocus()
  })

  it('groups the environmental variables and switches between them', async () => {
    const onChange = renderPanel()
    const variable = screen.getByLabelText('Environmental variable')
    expect([...variable.querySelectorAll('optgroup')].map((group) => group.getAttribute('label'))).toEqual([
      'Pollutants (AQMesh)',
      'Weather (AQMesh)',
      'Traffic (VivaCity)',
      'AQMesh pod health',
    ])
    await userEvent.selectOptions(variable, 'PM2_5')
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, metric: 'PM2_5' })
  })

  it('offers the time interval on the dashboard and the level filter on the readings page', async () => {
    renderPanel(DEFAULT_SETTINGS, 'dashboard')
    const interval = screen.getByLabelText<HTMLSelectElement>('Time interval')
    expect(interval.selectedOptions[0].textContent).toBe('Automatic: every reading')
    expect(screen.queryByLabelText(/^Level of/)).not.toBeInTheDocument()
  })

  it('filters readings by level, but only for variables the guide grades', async () => {
    const onChange = renderPanel(DEFAULT_SETTINGS, 'readings')
    await userEvent.selectOptions(screen.getByLabelText('Level of Nitrogen dioxide'), 'HIGH')
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, level: 'HIGH' })
  })

  it('disables the level filter for an ungraded variable', () => {
    renderPanel({ ...DEFAULT_SETTINGS, metric: 'TEMPERATURE', level: 'HIGH' }, 'readings')
    const level = screen.getByLabelText('Level of Temperature')
    expect(level).toBeDisabled()
    expect(level).toHaveValue('ANY')
  })

  it('switches the guide and the data-quality filters, and clears them all', async () => {
    const onChange = renderPanel({ ...DEFAULT_SETTINGS, includeFlagged: false })
    await userEvent.selectOptions(screen.getByLabelText('Health levels from'), 'UK_DAQI')
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, includeFlagged: false, guide: 'UK_DAQI' })

    await userEvent.click(screen.getByRole('switch', { name: 'Include zero-filled values' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, includeFlagged: false, includeZeroFilled: false })

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onChange).toHaveBeenLastCalledWith(DEFAULT_SETTINGS)
  })
})
