import { Text, type XAxisTickContentProps } from 'recharts'
import { formatTick } from '../../lib/format'
import { AXIS_TICK } from './axis'

/** A time label that stays inside the chart: the first starts at the left edge, the last ends at the right. */
export function TimeTick({ tick, domain, span }: { readonly tick: XAxisTickContentProps; readonly domain: readonly [number, number]; readonly span: number }) {
  const time = Number(tick.payload.value)
  const anchor = time <= domain[0] ? 'start' : time >= domain[1] ? 'end' : 'middle'
  return (
    <Text x={tick.x} y={tick.y} textAnchor={anchor} verticalAnchor="start" {...AXIS_TICK} className="recharts-cartesian-axis-tick-value">
      {formatTick(time, span)}
    </Text>
  )
}
