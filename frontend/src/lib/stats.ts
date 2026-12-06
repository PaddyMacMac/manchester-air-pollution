export interface Point {
  readonly x: number
  readonly y: number
}

export interface Line {
  readonly slope: number
  readonly intercept: number
}

/** The means of x and y and their sums of squares and products, or null for fewer than two points. */
function sums(points: readonly Point[]) {
  if (points.length < 2) {
    return null
  }
  const meanX = mean(points.map((point) => point.x))
  const meanY = mean(points.map((point) => point.y))
  let covariance = 0
  let varianceX = 0
  let varianceY = 0
  for (const { x, y } of points) {
    covariance += (x - meanX) * (y - meanY)
    varianceX += (x - meanX) ** 2
    varianceY += (y - meanY) ** 2
  }
  return { meanX, meanY, covariance, varianceX, varianceY }
}

/** Least-squares line through the points, or null when x does not vary. */
export function leastSquares(points: readonly Point[]): Line | null {
  const s = sums(points)
  if (!s || s.varianceX === 0) {
    return null
  }
  const slope = s.covariance / s.varianceX
  return { slope, intercept: s.meanY - slope * s.meanX }
}

/** Pearson correlation coefficient, or null when either variable is constant. */
export function pearson(points: readonly Point[]): number | null {
  const s = sums(points)
  return !s || s.varianceX === 0 || s.varianceY === 0 ? null : s.covariance / Math.sqrt(s.varianceX * s.varianceY)
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? Number.NaN : values.reduce((sum, value) => sum + value, 0) / values.length
}

/** Rounds to a fixed number of decimals without floating-point noise in the output. */
export function round(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/** A "nice" upper bound for an axis: 79.8 → 80, 412 → 450, 0.94 → 1. */
export function niceCeiling(value: number): number {
  if (value <= 0) {
    return 0
  }
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((candidate) => candidate * magnitude >= value) ?? 10
  return step * magnitude
}

/** Plain-language strength of a Pearson coefficient. */
export function describeCorrelation(coefficient: number | null): string {
  if (coefficient === null) return 'not enough variation to measure'
  const strength = Math.abs(coefficient)
  const word = strength >= 0.7 ? 'strong' : strength >= 0.4 ? 'moderate' : strength >= 0.2 ? 'weak' : 'no clear'
  if (word === 'no clear') return 'no clear relationship'
  return `${word} ${coefficient > 0 ? 'positive' : 'negative'} relationship`
}
