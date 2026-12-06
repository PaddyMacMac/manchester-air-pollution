import { type RefObject, useEffect, useState } from 'react'
import { Button, Container, Form } from 'react-bootstrap'
import { Icon } from '../components/Icon'
import type { Catalog } from '../dashboard/useCatalog'
import { MetricOptions } from './FilterPanel'
import { FilterSummary } from './FilterSummary'
import type { FilterSettings } from './settings'

interface Props {
  readonly settings: FilterSettings
  readonly onChange: (settings: FilterSettings) => void
  readonly catalog: Catalog
  /** The full search and filter panel: the bar shows once it has scrolled away under the navbar. */
  readonly panel: RefObject<HTMLElement | null>
}

/** The share of the panel still in view below which the bar takes over. */
const HIDDEN_ENOUGH = 0.4

/** Height of the sticky navbar, which the bar sits under. */
function navbarHeight(): number {
  return document.querySelector('.app-navbar')?.getBoundingClientRect().height ?? 0
}

/**
 * A slim bar under the navbar while the search and filter panel is out of view: the variable can be
 * changed right next to the charts, and the rest of the filters are summed up with a way back to them.
 */
export function FilterBar({ settings, onChange, catalog, panel }: Props) {
  const [top, setTop] = useState<number | undefined>(undefined)

  useEffect(() => {
    // Measured on every scroll rather than watched with an IntersectionObserver, which says nothing
    // when the page jumps straight past the panel (a fast fling, or a restored scroll position).
    let frame = 0
    const update = () => {
      frame = 0
      // Read afresh each time: the panel moves into the charts once they have loaded.
      const element = panel.current
      if (!element) {
        setTop(undefined)
        return
      }
      const offset = navbarHeight()
      const box = element.getBoundingClientRect()
      const inView = Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, offset))
      setTop(box.top < offset && inView < box.height * HIDDEN_ENOUGH ? offset : undefined)
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [panel])

  if (top === undefined) {
    return null
  }
  return (
    <div className="filter-bar" role="region" aria-label="Current filters" style={{ top }}>
      <Container fluid="xxl" className="filter-bar-inner">
        <label className="filter-bar-field">
          <Icon name="sliders2" />
          <span className="filter-bar-label">Showing</span>
          <Form.Select
            size="sm"
            aria-label="Variable shown on the charts"
            value={settings.metric}
            onChange={(event) => onChange({ ...settings, metric: event.target.value })}
          >
            <MetricOptions metrics={catalog.metrics} />
          </Form.Select>
        </label>
        <p className="filter-bar-summary">
          <FilterSummary settings={settings} catalog={catalog} />
        </p>
        <Button size="sm" variant="outline-primary" className="filter-bar-button" onClick={() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <Icon name="funnel" className="me-1" />
          All filters
        </Button>
      </Container>
    </div>
  )
}
