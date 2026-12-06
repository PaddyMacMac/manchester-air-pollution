import { createContext, useContext } from 'react'
import type { CurrentUser } from '../api/types'

/** Either nobody is signed in (optionally with a reason to show) or a user is. */
export type AuthState =
  | { readonly status: 'signed-out'; readonly notice?: string }
  | { readonly status: 'signed-in'; readonly user: CurrentUser; readonly expiresAt: string }

export interface AuthContextValue {
  readonly state: AuthState
  /** Rejects with an ApiError when the credentials are wrong. */
  readonly login: (username: string, password: string) => Promise<void>
  readonly logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return value
}
