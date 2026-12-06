import { BUCKETS, type BucketChoice, DEFAULT_SETTINGS, type FilterSettings, LEVEL_CHOICES, type LevelChoice } from './settings'

/** Bump the version when FilterSettings changes shape; older values are then ignored. */
export const SETTINGS_KEY = 'mtp.filters.v1'

type SettingsStorage = Pick<Storage, 'getItem' | 'setItem'>

/** localStorage when the browser allows it (private modes and sandboxes may not). */
export function browserStorage(): SettingsStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/**
 * Settings saved by an earlier visit. Each field is checked on its own: a missing, malformed or
 * out-of-date field falls back to its default, and the rest is kept. Dates are not brought back:
 * the data moves on, so a new visit starts from the whole period.
 */
export function parseSettings(text: string | null): FilterSettings {
  const saved = parseObject(text)
  if (!saved) {
    return DEFAULT_SETTINGS
  }
  return {
    from: DEFAULT_SETTINGS.from,
    to: DEFAULT_SETTINGS.to,
    sensorIds: stringsOr(saved.sensorIds, DEFAULT_SETTINGS.sensorIds),
    metric: stringOr(saved.metric, DEFAULT_SETTINGS.metric),
    bucket: choiceOr<BucketChoice>(saved.bucket, BUCKETS, DEFAULT_SETTINGS.bucket),
    guide: stringOr(saved.guide, DEFAULT_SETTINGS.guide),
    level: choiceOr<LevelChoice>(saved.level, LEVEL_CHOICES, DEFAULT_SETTINGS.level),
    includeFlagged: booleanOr(saved.includeFlagged, DEFAULT_SETTINGS.includeFlagged),
    includeZeroFilled: booleanOr(saved.includeZeroFilled, DEFAULT_SETTINGS.includeZeroFilled),
  }
}

export function loadSettings(storage: SettingsStorage | undefined): FilterSettings {
  try {
    return parseSettings(storage?.getItem(SETTINGS_KEY) ?? null)
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(storage: SettingsStorage | undefined, settings: FilterSettings): void {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, from: undefined, to: undefined }))
  } catch {
    // Storage full or blocked: the settings simply are not remembered.
  }
}

function parseObject(text: string | null): Readonly<Record<string, unknown>> | undefined {
  if (!text) {
    return undefined
  }
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined
  } catch {
    return undefined
  }
}

const stringOr = (value: unknown, fallback: string): string => (typeof value === 'string' ? value : fallback)

const booleanOr = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)

const stringsOr = (value: unknown, fallback: readonly string[]): readonly string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string') ? (value as string[]) : fallback

function choiceOr<T extends string>(value: unknown, choices: ReadonlyArray<{ readonly value: T }>, fallback: T): T {
  return choices.find((choice) => choice.value === value)?.value ?? fallback
}
