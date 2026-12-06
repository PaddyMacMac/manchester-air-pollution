import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { METRICS } from '../api/demo/catalog'
import { HEALTH_GUIDES } from '../api/demo/healthGuides'
import type { SensorSummary } from '../api/types'
import type { Catalog } from '../dashboard/useCatalog'
import { FilterBar } from './FilterBar'
import { DEFAULT_SETTINGS } from './settings'

const sensor = (sensorId: string, locationName: string): SensorSummary => ({
  sensorId,
  locationName,
  siteType: 'urban_roadside',
  latitude: 53.47,
  longitude: -2.24,
  readingCount: 10,
  firstReading: '2026-11-03T00:04:00Z',
  lastReading: '2026-12-02T21:10:59Z',
})

const CATALOG: Catalog = {
  metrics: METRICS,
  guides: HEALTH_GUIDES,
  sensors: [sensor('MCR-002', 'Piccadilly Gardens'), sensor('MCR-007', 'Princess Road / Moss Side')],
}

/** A 700 px panel whose top is `top` px down the 800 px window; no navbar. */
function placePanel(panel: HTMLElement, top: number) {
  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ x: 0, y: top, width: 400, height: 700 }))
}

/** Animation frames wait here until the next scroll, as a browser runs them after the event. */
let frames: FrameRequestCallback[] = []

function renderBar() {
  frames = []
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback))
  const panel = createRef<HTMLDivElement>()
  const onChange = vi.fn()
  render(
    <>
      <div ref={panel} />
      <FilterBar settings={DEFAULT_SETTINGS} onChange={onChange} catalog={CATALOG} panel={panel} />
    </>,
  )
  return { panel: panel.current as HTMLDivElement, onChange }
}

function scrollTo(panel: HTMLElement, top: number) {
  placePanel(panel, top)
  act(() => {
    fireEvent.scroll(window)
    const due = frames
    frames = []
    for (const callback of due) callback(0)
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FilterBar', () => {
  it('stays hidden while most of the filter panel is in view', () => {
    const { panel } = renderBar()
    scrollTo(panel, 200)
    scrollTo(panel, -300)
    expect(screen.queryByRole('region', { name: 'Current filters' })).not.toBeInTheDocument()
  })

  it('shows once the panel has mostly scrolled away, even when the page jumps straight past it', () => {
    const { panel } = renderBar()
    scrollTo(panel, 1400)
    scrollTo(panel, -2000)
    const bar = screen.getByRole('region', { name: 'Current filters' })
    expect(bar).toHaveTextContent('All locations (2)')
    expect(bar).toHaveTextContent('3 Nov – 2 Dec')

    scrollTo(panel, 100)
    expect(screen.queryByRole('region', { name: 'Current filters' })).not.toBeInTheDocument()
  })

  it('changes the variable from the bar and leads back to all the filters', async () => {
    const { panel, onChange } = renderBar()
    const scrollIntoView = vi.fn()
    panel.scrollIntoView = scrollIntoView
    scrollTo(panel, -2000)

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Variable shown on the charts' }), 'PM2_5')
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, metric: 'PM2_5' })

    await userEvent.click(screen.getByRole('button', { name: 'All filters' }))
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
  })
})
