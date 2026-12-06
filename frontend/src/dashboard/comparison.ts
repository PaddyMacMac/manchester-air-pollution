/** Vehicles per 15 minutes: traffic is what the dashboard compares pollution with first. */
export const DEFAULT_COMPARISON = 'VEHICLE_COUNT'

/** The variable to plot against: the one chosen, unless that is the charted variable itself. */
export function comparisonFor(metric: string, chosen: string): string {
  if (chosen !== metric) {
    return chosen
  }
  return metric === DEFAULT_COMPARISON ? 'NO2' : DEFAULT_COMPARISON
}
