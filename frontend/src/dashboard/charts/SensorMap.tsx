import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useState } from 'react'
import { MapContainer, Marker, Popup, ScaleControl, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import type { BandLimits, LocationStatistics, MetricView } from '../../api/types'
import { BandBadge } from '../../components/BandKey'
import { EmptyChart } from '../../components/Feedback'
import { Icon } from '../../components/Icon'
import { BAND_STYLE, classify } from '../../lib/bands'
import { inkOnSequential, SEQUENTIAL_BLUE, sequentialColor } from '../../lib/colors'
import { decimalsFor, formatFixed, formatMeasure, formatTime, humanise, shortLocation } from '../../lib/format'
import { type Placement, placeLabels } from '../../lib/labelPlacement'
import { LANDMARKS } from '../../lib/landmarks'
import { ATTRIBUTION, markerRadius, markerValue, type MapValue, TILE_URL } from './sensorMapModel'

/** Below this width in pixels the map is fitted more tightly, its names are shortened and the landmarks go unnamed. */
const NARROW_MAP = 480

/** How far a label moves off its marker's centre: a radius out, and its shift up or down. */
function labelOffset({ side, shift }: Placement, radius: number): [number, number] {
  switch (side) {
    case 'left':
      return [-radius, shift]
    case 'right':
      return [radius, shift]
    case 'top':
      return [0, -radius]
    case 'bottom':
      return [0, radius]
  }
}

/** A sensor's name on the map: the first part of its place, with the usual map abbreviations when space is short. */
function mapLabel(name: string, narrow: boolean): string {
  const short = shortLocation(name)
  return narrow ? short.replace(/\bRoad\b/g, 'Rd').replace(/\bGardens\b/g, 'Gdns') : short
}

interface Props {
  readonly locations: readonly LocationStatistics[]
  readonly metric: MetricView
  /** Health limits of the metric, when the chosen guide grades it. */
  readonly limits?: BandLimits
  /** The latest reading at each sensor, or its average over the filtered period. */
  readonly shown: MapValue
}

/** Single-stroke marks drawn inside a sensor's circle, one per band. */
const BAND_MARK = { SAFE: 'check-lg', WARNING: 'exclamation-lg', HIGH: 'x-lg' } as const

/**
 * The sensors on an OpenStreetMap street map. Each circle takes the colour and mark of its value's
 * health band (or a blue shade for variables without bands); its size shows the value. Manchester
 * landmarks are labelled for orientation, and every sensor opens a popup with its figures.
 */
export function SensorMap({ locations, metric, limits, shown }: Props) {
  const [tilesFailed, setTilesFailed] = useState(false)
  if (locations.length === 0) {
    return <EmptyChart />
  }
  const bounds = L.latLngBounds(locations.map((location) => [location.latitude, location.longitude]))
  const values = locations.map((location) => markerValue(location, shown))
  // A margin round the outermost sensors. Names can sit above or below a marker as well as beside
  // it, so the margin stays small, and smaller still on a phone, to keep the city large.
  const padding: [number, number] = window.matchMedia?.(`(max-width: ${NARROW_MAP - 0.02}px)`).matches ? [24, 28] : [60, 36]

  return (
    <figure className="sensor-map mb-0">
      <div role="region" aria-label={`Map of ${locations.length} sensor locations`}>
        <MapContainer
          bounds={bounds}
          boundsOptions={{ padding }}
          // Fine steps, so the sensors fill the map at any width rather than stopping a quarter-step short.
          zoomSnap={0.1}
          zoomDelta={0.5}
          scrollWheelZoom={false}
          className="sensor-map-canvas"
        >
          <TileLayer url={TILE_URL} attribution={ATTRIBUTION} eventHandlers={{ tileerror: () => setTilesFailed(true) }} />
          <ScaleControl imperial={false} />
          <MapMarkers locations={locations} metric={metric} limits={limits} shown={shown} values={values} />
        </MapContainer>
      </div>
      <figcaption className="map-legend">
        {tilesFailed && (
          <span className="map-note">
            <Icon name="wifi-off" className="me-1" />
            The street map could not load here, so the sensors and landmarks are shown on a plain background.
          </span>
        )}
        {limits ? (
          <span>
            <Icon name="circle-half" className="me-1" />
            Larger circles have a higher {shown === 'latest' ? 'latest reading' : 'average'} ({formatFixed(Math.min(...values), decimalsFor(metric.code))}–
            {formatFixed(Math.max(...values), decimalsFor(metric.code))} {metric.unit}); the colour and mark show its level. Grey
            diamonds are landmarks. Select a sensor for its full name and figures.
          </span>
        ) : (
          <span className="d-inline-flex flex-wrap align-items-center gap-2">
            <span>{formatFixed(Math.min(...values), decimalsFor(metric.code))}</span>
            <span className="map-legend-ramp" style={{ background: `linear-gradient(90deg, ${SEQUENTIAL_BLUE.join(', ')})` }} />
            <span>{formatFixed(Math.max(...values), decimalsFor(metric.code))}</span>
            <span className="text-secondary">
              {metric.label} ({metric.unit}) · larger and darker is higher · grey diamonds are landmarks
            </span>
          </span>
        )}
      </figcaption>
    </figure>
  )
}

interface MarkerProps extends Props {
  readonly values: readonly number[]
}

/** The markers, with their labels placed for the current zoom so they do not cover each other. */
function MapMarkers({ locations, metric, limits, shown, values }: MarkerProps) {
  const map = useMap()
  const [, setView] = useState(0)
  useMapEvents({ zoomend: () => setView((value) => value + 1), moveend: () => setView((value) => value + 1) })
  const min = Math.min(...values)
  const max = Math.max(...values)

  // Pixel positions change with every zoom and pan (each bumps `view` and re-renders), so the label
  // sides are worked out afresh each time; it is a handful of points. On a narrow map the sensors'
  // names need all the room, so the landmarks keep their diamonds without names.
  const centre = map.getCenter()
  const size = map.getSize()
  const narrow = size.x < NARROW_MAP
  const label = (location: LocationStatistics) => mapLabel(location.locationName, narrow)
  const sides = placeLabels(
    [
      ...locations.map((location) => {
        const point = map.latLngToContainerPoint([location.latitude, location.longitude])
        const preferred = location.longitude < centre.lng ? 'left' : 'right'
        const radius = markerRadius(markerValue(location, shown), min, max)
        return { id: location.sensorId, x: point.x, y: point.y, r: radius, label: label(location), preferred } as const
      }),
      ...(narrow ? [] : LANDMARKS).map((landmark) => {
        const point = map.latLngToContainerPoint([landmark.latitude, landmark.longitude])
        const preferred = landmark.longitude < centre.lng ? 'left' : 'right'
        return { id: landmark.name, x: point.x, y: point.y, r: 5, label: landmark.name, preferred, minor: true } as const
      }),
    ],
    size.x,
    size.y,
    [
      // Leaflet's zoom buttons, top left, and the scale and credits along the bottom.
      { left: 0, top: 0, right: 49, bottom: 79 },
      { left: 0, top: size.y - 24, right: size.x, bottom: size.y },
    ],
  )

  const decimals = decimalsFor(metric.code)
  return (
    <>
      {LANDMARKS.map((landmark) => (
        <Marker
          key={landmark.name}
          position={[landmark.latitude, landmark.longitude]}
          icon={LANDMARK_ICON}
          interactive={false}
          keyboard={false}
        >
          <LabelTooltip placement={sides.get(landmark.name)} radius={5} className="landmark-label">
            {landmark.name}
          </LabelTooltip>
        </Marker>
      ))}
      {locations.map((location) => {
        const value = markerValue(location, shown)
        const band = limits && classify(value, limits)
        const radius = markerRadius(value, min, max)
        const fill = band ? BAND_STYLE[band].color : sequentialColor(value, min, max)
        const ink = band ? BAND_STYLE[band].onColor : inkOnSequential(fill)
        const description = `${location.locationName}: ${shown === 'latest' ? 'latest' : 'average'} ${formatMeasure(value, metric.unit, decimals)}${band ? `, ${BAND_STYLE[band].label.toLowerCase()}` : ''}`
        return (
          <Marker
            // Leaflet sets a marker's title once, so a new value to show makes a new marker.
            key={`${location.sensorId}|${shown}`}
            position={[location.latitude, location.longitude]}
            icon={sensorIcon(radius, fill, ink, band && BAND_MARK[band])}
            title={description}
            alt={description}
          >
            <LabelTooltip placement={sides.get(location.sensorId)} radius={radius} className="sensor-label">
              {label(location)}
            </LabelTooltip>
            <Popup>
              <SensorPopup location={location} metric={metric} limits={limits} />
            </Popup>
          </Marker>
        )
      })}
    </>
  )
}

/** A permanent label beside its marker; a landmark with no room has none. Keyed by place, so a new place remounts it. */
function LabelTooltip({ placement, radius, className, children }: { readonly placement: Placement | undefined; readonly radius: number; readonly className: string; readonly children: string }) {
  if (!placement) {
    return null
  }
  return (
    <Tooltip key={`${placement.side}${placement.shift}`} permanent direction={placement.side} offset={labelOffset(placement, radius)} className={className}>
      {children}
    </Tooltip>
  )
}

const LANDMARK_ICON = L.divIcon({ className: 'landmark-pin', html: '<span></span>', iconSize: [10, 10] })

/** Icons are cached by look, so a re-render on zoom or pan does not rebuild every marker. */
const sensorIcons = new Map<string, L.DivIcon>()

function sensorIcon(radius: number, fill: string, ink: string, mark: string | undefined): L.DivIcon {
  const size = Math.round(radius * 2)
  const key = `${size}|${fill}|${ink}|${mark ?? ''}`
  const cached = sensorIcons.get(key)
  if (cached) {
    return cached
  }
  const icon = L.divIcon({
    className: 'sensor-pin',
    html: `<span style="width:${size}px;height:${size}px;background:${fill};color:${ink};font-size:${Math.round(radius * 1.05)}px">${mark ? `<i class="bi bi-${mark}" aria-hidden="true"></i>` : ''}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
  sensorIcons.set(key, icon)
  return icon
}

function SensorPopup({ location, metric, limits }: { readonly location: LocationStatistics; readonly metric: MetricView; readonly limits?: BandLimits }) {
  const decimals = decimalsFor(metric.code)
  const level = (value: number) => limits && <BandBadge band={classify(value, limits)} className="ms-1" />
  return (
    <div className="map-popup">
      <strong className="d-block">{location.locationName}</strong>
      <span className="small text-secondary">
        {location.sensorId} · {humanise(location.siteType)}
      </span>
      <dl className="map-popup-figures">
        <dt>Latest</dt>
        <dd>
          {formatMeasure(location.latestValue, metric.unit, decimals)} at {formatTime(location.latestAt)}
          {level(location.latestValue)}
        </dd>
        <dt>Average</dt>
        <dd>
          {formatMeasure(location.average, metric.unit, decimals)}
          {level(location.average)}
        </dd>
        <dt>Highest</dt>
        <dd>{formatMeasure(location.maximum, metric.unit, decimals)}</dd>
        <dt>Readings</dt>
        <dd>{location.samples}</dd>
      </dl>
    </div>
  )
}
