import { INK } from '../../lib/colors'

/** Shared Recharts chrome: hairline solid grid, recessive axes, tabular tick figures. */
export const AXIS_TICK = { fill: INK.secondary, fontSize: 11 } as const
export const AXIS_LINE = { stroke: INK.axis } as const
export const GRID = { stroke: INK.grid, strokeDasharray: undefined, vertical: false } as const
export const CURSOR = { stroke: INK.axis, strokeWidth: 1 } as const
