/**
 * Chart palette. Colour in a chart means one of two things:
 *
 * - a health level (safe, warning, high) for variables a guide grades, in the STATUS colours, always
 *   with an icon and a label as well;
 * - plain magnitude for everything else, in one blue that is never a traffic-light colour.
 *
 * The same colours are Bootstrap's success, warning and danger (see styles/theme.css), so badges,
 * bars and table cells match the charts. They were checked with the data-viz palette validator on white: every pair
 * stays at least ΔE 9.8 apart for red–green colour-blind readers (target 8) and 21.8 for everyone
 * else. White text reaches 4.5:1 on green and red; amber takes dark text and, at 2.15:1 on white,
 * is never the only cue.
 */
export const STATUS = {
  safe: { color: '#08845a', onColor: '#ffffff', ink: '#05603d' },
  warning: { color: '#f0a020', onColor: '#2b1a00', ink: '#7a4a00' },
  high: { color: '#dc3a1e', onColor: '#ffffff', ink: '#9a2510' },
} as const

/** Variables without health limits: weather, traffic, pod health, NO, NOx, CO2. */
export const NEUTRAL_SERIES = '#2f6aa6'

/** Blue steps, light to dark, for magnitude on ungraded variables. */
export const SEQUENTIAL_BLUE = [
  '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0',
  '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e',
] as const

export const INK = {
  primary: '#102a35',
  secondary: '#51697a',
  /** The data line drawn over band tints: the brand's deep teal, softer than black. */
  line: '#1f5f6e',
  grid: '#e2eaee',
  axis: '#c3d0d6',
  surface: '#ffffff',
} as const

/** Colour for a value in [min, max] on the sequential ramp. */
export function sequentialColor(value: number, min: number, max: number): string {
  const share = max > min ? (value - min) / (max - min) : 1
  const index = Math.round(Math.min(1, Math.max(0, share)) * (SEQUENTIAL_BLUE.length - 1))
  return SEQUENTIAL_BLUE[index]
}

/** Readable text on a sequential cell: dark on the light half, white on the dark half. */
export function inkOnSequential(color: string): string {
  return SEQUENTIAL_BLUE.indexOf(color as (typeof SEQUENTIAL_BLUE)[number]) >= 5 ? '#ffffff' : '#0b2540'
}
