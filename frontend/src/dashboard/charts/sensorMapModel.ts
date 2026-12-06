import type { LocationStatistics } from '../../api/types'

/** The map shows each sensor's latest reading (its current state) or its average over the period. */
export type MapValue = 'latest' | 'average'

/**
 * OpenStreetMap's standard tiles. Their usage policy asks for this attribution and for light use;
 * for heavy use, point this (and the img-src of the server's Content-Security-Policy) at your own
 * tile server or a commercial provider.
 */
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const MIN_RADIUS = 11
const MAX_RADIUS = 20

export function markerValue(location: LocationStatistics, shown: MapValue): number {
  return shown === 'latest' ? location.latestValue : location.average
}

/** Circle radius in pixels: the area grows with the value across the range shown. */
export function markerRadius(value: number, min: number, max: number): number {
  return max > min ? MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt((value - min) / (max - min)) : 14
}
