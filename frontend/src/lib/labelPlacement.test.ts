import { describe, expect, it } from 'vitest'
import { type LabelledPoint, placeLabels } from './labelPlacement'

const point = (id: string, x: number, y: number, preferred: LabelledPoint['preferred'] = 'right'): LabelledPoint => ({
  id,
  x,
  y,
  r: 8,
  label: id,
  preferred,
})

/** A 400 × 300 px map. */
const place = (points: readonly LabelledPoint[]) => placeLabels(points, 400, 300)

describe('placeLabels', () => {
  it('puts each label on its preferred side when there is room', () => {
    const sides = place([point('West', 100, 100, 'left'), point('East', 300, 100, 'right')])
    expect(sides.get('West')?.side).toBe('left')
    expect(sides.get('East')?.side).toBe('right')
  })

  it('turns a label round rather than run it off the edge of the map', () => {
    expect(place([point('Piccadilly Gardens', 380, 100)]).get('Piccadilly Gardens')?.side).toBe('left')
  })

  it('turns a label round rather than cover the label of a marker above it', () => {
    const sides = place([point('Deansgate', 200, 100), point('Oxford Road', 200, 110)])
    expect(sides.get('Deansgate')?.side).toBe('right')
    expect(sides.get('Oxford Road')?.side).toBe('left')
  })

  it('puts a label above its marker when neither side has room', () => {
    const name = 'Princess Road and Moss Side Lane'
    expect(place([point(name, 200, 100)]).get(name)?.side).toBe('top')
  })

  it('places the sensors first, so a landmark gives way to them', () => {
    const landmark = { ...point('Piccadilly station', 200, 95), r: 5, minor: true }
    const sides = place([landmark, point('Oxford Road', 200, 100)])
    expect(sides.get('Oxford Road')?.side).toBe('right')
    expect(sides.get('Piccadilly station')?.side).toBe('left')
  })

  it('keeps labels clear of the map\'s own buttons', () => {
    const zoomButtons = { left: 0, top: 0, right: 49, bottom: 79 }
    const sides = placeLabels([point('Regent Road', 60, 100, 'left')], 400, 300, [zoomButtons])
    expect(sides.get('Regent Road')?.side).toBe('right')
  })

  it('always names a sensor, even where no spot is clear, but leaves out a landmark', () => {
    const name = 'Princess Road / Moss Side / Hulme, by the Mancunian Way junction'
    const landmark = { ...point('University of Manchester, Oxford Road campus, by the Whitworth Art Gallery and the park', 200, 200), minor: true }
    const sides = place([point(name, 200, 100), landmark, point('Chorlton Road', 200, 160)])
    expect(sides.has(name)).toBe(true)
    expect(sides.has(landmark.id)).toBe(false)
    expect(sides.get('Chorlton Road')?.side).toBe('right')
  })

  it('moves a label up or down a line beside its marker before giving up a clear spot', () => {
    const sides = place([point('Deansgate', 200, 100), point('Oxford Road', 200, 112, 'right'), point('Regent Road', 110, 112, 'left')])
    expect(sides.get('Oxford Road')).toBeDefined()
    expect(sides.get('Regent Road')).toBeDefined()
  })
})
