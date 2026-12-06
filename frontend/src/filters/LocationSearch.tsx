import { type KeyboardEvent, useId, useRef, useState } from 'react'
import { Button, Dropdown, Form } from 'react-bootstrap'
import type { SensorSummary } from '../api/types'
import { Icon } from '../components/Icon'
import { humanise } from '../lib/format'
import { isLocationSelected, locationSummary, searchLocations, toggleLocation } from './settings'

interface Props {
  readonly sensors: readonly SensorSummary[]
  /** Empty means all locations. */
  readonly selected: readonly string[]
  readonly onChange: (sensorIds: readonly string[]) => void
}

/** A dropdown of every sensor location with a search box: type to narrow the list, tick to choose. */
export function LocationSearch({ sensors, selected, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const toggleRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const matches = searchLocations(sensors, text)
  const allIds = sensors.map((sensor) => sensor.sensorId)

  const toggle = (next: boolean) => {
    setOpen(next)
    if (!next) setText('')
  }

  // The dropdown ignores Escape from a search box, so the box handles it: the first press clears the
  // text, the next closes the list and puts the focus back on the button.
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (text) {
      setText('')
    } else {
      toggle(false)
      toggleRef.current?.focus()
    }
  }

  return (
    <>
      <Form.Label id={`${id}-label`} htmlFor={`${id}-toggle`} className="filter-label">
        <Icon name="geo-alt" />
        Location
      </Form.Label>
      <Dropdown show={open} autoClose="outside" onToggle={toggle}>
        <Dropdown.Toggle ref={toggleRef} id={`${id}-toggle`} variant="light" className="location-toggle" aria-labelledby={`${id}-label ${id}-summary`}>
          <Icon name="search" className="text-secondary me-2" />
          <span id={`${id}-summary`} className="text-truncate">
            {locationSummary(selected, sensors)}
          </span>
        </Dropdown.Toggle>
        <Dropdown.Menu className="location-menu">
          <div className="px-2 pb-2">
            <Form.Control
              type="search"
              size="sm"
              placeholder="Search by place, site id or site type"
              aria-label="Search locations"
              value={text}
              autoFocus
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onSearchKey}
            />
            <div className="d-flex flex-wrap gap-1 mt-2">
              <Button size="sm" variant="outline-secondary" disabled={selected.length === 0} onClick={() => onChange([])}>
                <Icon name="check2-all" className="me-1" />
                All locations
              </Button>
              {text && matches.length > 0 && matches.length < sensors.length && (
                <Button size="sm" variant="outline-secondary" onClick={() => onChange(matches.map((sensor) => sensor.sensorId))}>
                  <Icon name="funnel" className="me-1" />
                  Only these {matches.length}
                </Button>
              )}
            </div>
          </div>
          <div className="location-options" role="group" aria-label="Locations">
            {matches.map((sensor) => (
              <Form.Check
                key={sensor.sensorId}
                id={`${id}-${sensor.sensorId}`}
                className="location-option"
                checked={isLocationSelected(selected, sensor.sensorId)}
                onChange={() => onChange(toggleLocation(selected, allIds, sensor.sensorId))}
                label={
                  <>
                    <span className="d-block">{sensor.locationName}</span>
                    <small className="text-secondary">
                      {sensor.sensorId} · {humanise(sensor.siteType)}
                    </small>
                  </>
                }
              />
            ))}
            {matches.length === 0 && <p className="small text-secondary px-3 py-2 mb-0">No location matches “{text}”.</p>}
          </div>
        </Dropdown.Menu>
      </Dropdown>
    </>
  )
}
