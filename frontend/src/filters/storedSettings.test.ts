import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './settings'
import { loadSettings, parseSettings, saveSettings, SETTINGS_KEY } from './storedSettings'

describe('remembered filters', () => {
  it('starts from the defaults when nothing usable was saved', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('[1, 2]')).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps every valid field and replaces each invalid one with its default', () => {
    const saved = JSON.stringify({ metric: 'PM2_5', sensorIds: ['MCR-001', 7], bucket: 'FORTNIGHT', level: 'HIGH', includeFlagged: false })

    expect(parseSettings(saved)).toEqual({
      ...DEFAULT_SETTINGS,
      metric: 'PM2_5',
      sensorIds: DEFAULT_SETTINGS.sensorIds,
      bucket: DEFAULT_SETTINGS.bucket,
      level: 'HIGH',
      includeFlagged: false,
    })
  })

  it('reads back what it saved', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) }
    const settings = { ...DEFAULT_SETTINGS, sensorIds: ['MCR-007'], guide: 'UK_DAQI' }

    saveSettings(storage, settings)

    expect(store.has(SETTINGS_KEY)).toBe(true)
    expect(loadSettings(storage)).toEqual(settings)
  })

  it('does not bring back the dates of an earlier visit, because the data moves on', () => {
    const saved = JSON.stringify({ ...DEFAULT_SETTINGS, from: '2026-11-25T21:10', to: '2026-12-02T21:10', metric: 'PM10' })

    expect(parseSettings(saved)).toEqual({ ...DEFAULT_SETTINGS, metric: 'PM10' })
  })

  it('works without storage', () => {
    expect(loadSettings(undefined)).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings(undefined, DEFAULT_SETTINGS)).not.toThrow()
  })
})
