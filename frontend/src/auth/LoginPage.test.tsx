import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearSession, currentSession } from '../api/session'
import { useAuth } from './AuthContext'
import { AuthProvider } from './AuthProvider'
import { LoginPage } from './LoginPage'

function Harness() {
  const { state } = useAuth()
  return state.status === 'signed-in' ? <p>Welcome {state.user.displayName}</p> : <LoginPage />
}

function respond(status: number, body: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearSession()
  })

  it('signs in and keeps the session', async () => {
    const fetchMock = respond(200, {
      accessToken: 'token-123',
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      user: { username: 'admin', displayName: 'Administrator', roles: ['ADMIN'] },
    })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <AuthProvider>
        <Harness />
      </AuthProvider>,
    )

    // The sample account is filled in and shown under the form, so signing in is one click.
    const note = screen.getByRole('note', { name: 'Sample account' })
    expect(within(note).getAllByRole('term').map((term) => term.textContent)).toEqual(['Username', 'Password'])
    expect(within(note).getAllByRole('definition').map((value) => value.textContent)).toEqual(['demo', 'demo'])
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Welcome Administrator')).toBeInTheDocument()
    expect(currentSession()?.token).toBe('token-123')
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/auth/login')
    expect(JSON.parse(String(init.body))).toEqual({ username: 'demo', password: 'demo' })
  })

  it('explains a rejected password', async () => {
    vi.stubGlobal('fetch', respond(401, { title: 'Login failed', detail: 'Incorrect username or password.' }))
    render(
      <AuthProvider>
        <Harness />
      </AuthProvider>,
    )

    await userEvent.clear(screen.getByLabelText('Username'))
    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.clear(screen.getByLabelText('Password'))
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password.')
    expect(currentSession()).toBeNull()
  })
})
