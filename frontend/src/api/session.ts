import type { CurrentUser } from './types'

/**
 * The signed-in session: bearer token, user and expiry. Kept in sessionStorage so a reload keeps the
 * user signed in but closing the tab signs them out. Storage can be unavailable (private modes,
 * sandboxed previews), so every access is guarded and memory is the fallback.
 */
export interface Session {
  readonly token: string
  readonly user: CurrentUser
  readonly expiresAt: string
}

const STORAGE_KEY = 'mtp.session'
const listeners = new Set<() => void>()
let current: Session | null = restore()

export function currentSession(): Session | null {
  if (current && Date.parse(current.expiresAt) <= Date.now()) {
    clearSession()
  }
  return current
}

export function saveSession(session: Session): void {
  current = session
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage unavailable: the session lives in memory only.
  }
}

export function clearSession(): void {
  current = null
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to remove.
  }
}

/** Called by the API client when the server rejects the token. */
export function expireSession(): void {
  clearSession()
  listeners.forEach((listener) => listener())
}

export function onSessionExpired(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function restore(): Session | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return null
    }
    const session = JSON.parse(stored) as Session
    return Date.parse(session.expiresAt) > Date.now() ? session : null
  } catch {
    return null
  }
}
