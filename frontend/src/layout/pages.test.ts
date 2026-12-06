import { describe, expect, it } from 'vitest'
import { hashFor, pageFromHash } from './pages'

describe('page addresses', () => {
  it('reads the page from the address and falls back to the dashboard', () => {
    expect(pageFromHash('#/readings')).toBe('readings')
    expect(pageFromHash('#imports')).toBe('imports')
    expect(pageFromHash('')).toBe('dashboard')
    expect(pageFromHash('#/nowhere')).toBe('dashboard')
  })

  it('writes an address every page can be read back from', () => {
    for (const page of ['dashboard', 'readings', 'imports'] as const) {
      expect(pageFromHash(hashFor(page))).toBe(page)
    }
  })
})
