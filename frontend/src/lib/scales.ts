const HOUR = 3_600_000
const TIME_STEPS = [HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, 24 * HOUR, 48 * HOUR, 7 * 24 * HOUR, 30 * 24 * HOUR]
const NICE_STEPS = [1, 1.5, 2, 2.5, 4, 5, 10]

/** Round-number ticks for a time axis: whole hours within a day, whole days beyond. */
export function timeTicks([start, end]: readonly [number, number], maxTicks = 5): number[] {
  if (end <= start) {
    return [start]
  }
  const step = TIME_STEPS.find((candidate) => (end - start) / candidate <= maxTicks - 1) ?? TIME_STEPS.at(-1)!
  const ticks: number[] = []
  for (let tick = Math.ceil(start / step) * step; tick <= end; tick += step) {
    ticks.push(tick)
  }
  return ticks.length > 0 ? ticks : [start, end]
}

export interface NiceScale {
  readonly domain: [number, number]
  readonly ticks: number[]
}

/**
 * Axis range and evenly spaced round ticks. Starts from zero when the data sits well above it
 * (concentrations, counts); otherwise hugs the data (pressure, signal strength).
 */
export function niceScale(values: readonly number[], targetTicks = 4): NiceScale {
  if (values.length === 0) {
    return { domain: [0, 1], ticks: [0, 1] }
  }
  let low = Math.min(...values)
  let high = Math.max(...values)
  if (low >= 0 && low <= high * 0.5) {
    low = 0
  } else if (high <= 0 && high >= low * 0.5) {
    high = 0
  }
  if (low === high) {
    high = low === 0 ? 1 : low + Math.abs(low) * 0.1
  }
  const step = niceStep((high - low) / targetTicks)
  const start = Math.floor(low / step) * step
  const end = Math.ceil(high / step) * step
  const ticks: number[] = []
  for (let index = 0; start + index * step <= end + step / 1000; index++) {
    ticks.push(Number((start + index * step).toPrecision(12)))
  }
  return { domain: [ticks[0], ticks.at(-1)!], ticks }
}

function niceStep(rough: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  return (NICE_STEPS.find((candidate) => candidate * magnitude >= rough) ?? 10) * magnitude
}
