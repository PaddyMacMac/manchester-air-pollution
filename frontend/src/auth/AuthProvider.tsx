import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { clearSession, currentSession, onSessionExpired, saveSession } from '../api/session'
import { AuthContext, type AuthState } from './AuthContext'

const EXPIRED_NOTICE = 'Your session has ended. Please sign in again.'

function initialState(): AuthState {
  const session = currentSession()
  return session ? { status: 'signed-in', user: session.user, expiresAt: session.expiresAt } : { status: 'signed-out' }
}

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)

  const login = useCallback(async (username: string, password: string) => {
    const response = await api.login(username, password)
    saveSession({ token: response.accessToken, user: response.user, expiresAt: response.expiresAt })
    setState({ status: 'signed-in', user: response.user, expiresAt: response.expiresAt })
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setState({ status: 'signed-out' })
  }, [])

  // The API client reports a rejected token; also sign out when the token's lifetime runs out.
  useEffect(() => onSessionExpired(() => setState({ status: 'signed-out', notice: EXPIRED_NOTICE })), [])
  useEffect(() => {
    if (state.status !== 'signed-in') {
      return undefined
    }
    const remaining = Math.min(Date.parse(state.expiresAt) - Date.now(), 2_147_483_647)
    const timer = setTimeout(() => {
      clearSession()
      setState({ status: 'signed-out', notice: EXPIRED_NOTICE })
    }, Math.max(remaining, 0))
    return () => clearTimeout(timer)
  }, [state])

  const value = useMemo(() => ({ state, login, logout }), [state, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}
