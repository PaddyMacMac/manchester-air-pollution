/**
 * Places point labels beside their markers so that, where there is room, no label covers another
 * label or a marker, or runs off the map. Pure geometry in screen pixels: the map works out the
 * pixels, this decides where each label goes.
 */
export type Side = 'left' | 'right' | 'top' | 'bottom'

/** Where a label sits: on a side of its marker, and for left and right, moved up or down a line. */
export interface Placement {
  readonly side: Side
  /** Vertical shift in pixels (left and right only). */
  readonly shift: number
}

export interface LabelledPoint {
  readonly id: string
  readonly x: number
  readonly y: number
  /** Marker radius in pixels. */
  readonly r: number
  readonly label: string
  /** Tried first, then the other side: usually away from the middle of the map. */
  readonly preferred: 'left' | 'right'
  /** Named only where there is room once the others are placed (landmarks); the others are always named. */
  readonly minor?: boolean
}

export interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** Rough advance width of the bold label font at 12px, plus the label's padding: enough to keep labels apart. */
const CHARACTER_WIDTH = 7.2
const PADDING = 10
/** Leaflet's tooltip margin between a marker and its label. */
const GAP = 6
const HEIGHT = 18
/** Clear space kept at the map's edges. */
const EDGE = 4

function labelBox(point: LabelledPoint, { side, shift }: Placement): Box {
  const width = point.label.length * CHARACTER_WIDTH + PADDING
  const across = { left: point.x - width / 2, right: point.x + width / 2 }
  const beside = { top: point.y + shift - HEIGHT / 2, bottom: point.y + shift + HEIGHT / 2 }
  switch (side) {
    case 'left':
      return { ...beside, left: point.x - point.r - GAP - width, right: point.x - point.r - GAP }
    case 'right':
      return { ...beside, left: point.x + point.r + GAP, right: point.x + point.r + GAP + width }
    case 'top':
      return { ...across, top: point.y - point.r - GAP - HEIGHT, bottom: point.y - point.r - GAP }
    case 'bottom':
      return { ...across, top: point.y + point.r + GAP, bottom: point.y + point.r + GAP + HEIGHT }
  }
}

function overlap(a: Box, b: Box): number {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
}

function markerBox(point: LabelledPoint): Box {
  return { left: point.x - point.r - 2, right: point.x + point.r + 2, top: point.y - point.r - 2, bottom: point.y + point.r + 2 }
}

/** Pixels of the box outside the map. */
function outside(box: Box, width: number, height: number): number {
  const w = box.right - box.left
  const h = box.bottom - box.top
  const inW = Math.max(0, Math.min(box.right, width - EDGE) - Math.max(box.left, EDGE))
  const inH = Math.max(0, Math.min(box.bottom, height - EDGE) - Math.max(box.top, EDGE))
  return w * h - inW * inH
}

/**
 * Where each label goes, worked out top to bottom, sensors before landmarks. Each label takes the
 * first spot that is clear of the map's edges, other labels, other markers and the `blocked` areas
 * (the map's own buttons). A sensor with no clear spot still gets the one that covers least, so
 * every sensor is always named; a landmark with no clear spot is left out.
 */
export function placeLabels(points: readonly LabelledPoint[], width: number, height: number, blocked: readonly Box[] = []): ReadonlyMap<string, Placement> {
  const placed: Box[] = [...blocked]
  const placements = new Map<string, Placement>()
  const order = [...points].sort((a, b) => Number(Boolean(a.minor)) - Number(Boolean(b.minor)) || a.y - b.y)
  for (const point of order) {
    const other = point.preferred === 'left' ? 'right' : 'left'
    const candidates: Placement[] = [
      { side: point.preferred, shift: 0 },
      { side: other, shift: 0 },
      { side: 'top', shift: 0 },
      { side: 'bottom', shift: 0 },
      { side: point.preferred, shift: -HEIGHT },
      { side: point.preferred, shift: HEIGHT },
      { side: other, shift: -HEIGHT },
      { side: other, shift: HEIGHT },
    ]
    const markers = points.filter((entry) => entry.id !== point.id).map(markerBox)
    const cost = (candidate: Placement) => {
      const box = labelBox(point, candidate)
      return (
        outside(box, width, height) * 4 +
        placed.reduce((sum, other) => sum + overlap(box, other), 0) +
        markers.reduce((sum, marker) => sum + overlap(box, marker), 0)
      )
    }
    const scored = candidates.map((candidate) => ({ candidate, cost: cost(candidate) }))
    const clear = scored.find((entry) => entry.cost === 0)
    const chosen = clear ?? (point.minor ? undefined : scored.reduce((best, entry) => (entry.cost < best.cost ? entry : best)))
    if (chosen) {
      placements.set(point.id, chosen.candidate)
      placed.push(labelBox(point, chosen.candidate))
    }
  }
  return placements
}
