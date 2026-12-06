import { describe, expect, it } from 'vitest'
import { endingToday } from './today'

const CSV = [
  'guid,sensor_id,location_name,time_stamp,NO2_ugm3',
  'a,MCR-001,Oxford Road,2026-11-03T00:02:02Z,17.9',
  'b,MCR-006,"Regent Road, Salford",2026-12-02T21:10:59Z,33.2',
].join('\n')

const at = (iso: string) => Date.parse(iso)

describe('endingToday', () => {
  it('moves every reading by whole days so the newest falls in the last 24 hours', () => {
    const moved = endingToday(CSV, at('2026-12-06T09:00:00Z'))

    expect(moved).toContain('a,MCR-001,Oxford Road,2026-11-06T00:02:02Z,17.9')
    expect(moved).toContain('b,MCR-006,"Regent Road, Salford",2026-12-05T21:10:59Z,33.2')
  })

  it('keeps the newest reading at or before now, so nothing is in the future', () => {
    // 21:10 has not come yet at 20:00, so the newest reading lands on the day before.
    expect(endingToday(CSV, at('2026-12-06T20:00:00Z'))).toContain('2026-12-05T21:10:59Z')
    expect(endingToday(CSV, at('2026-12-06T22:00:00Z'))).toContain('2026-12-06T21:10:59Z')
  })

  it('leaves data that already ends in the last 24 hours alone', () => {
    expect(endingToday(CSV, at('2026-12-02T22:00:00Z'))).toBe(CSV)
  })

  it('moves data back when the clock is earlier than the data', () => {
    expect(endingToday(CSV, at('2026-11-20T23:00:00Z'))).toContain('2026-11-20T21:10:59Z')
  })

  it('leaves text without timestamps alone', () => {
    expect(endingToday('a,b\n1,2', at('2026-12-06T09:00:00Z'))).toBe('a,b\n1,2')
  })
})
