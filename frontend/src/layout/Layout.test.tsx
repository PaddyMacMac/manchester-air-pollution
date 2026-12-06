import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { APP_NAME } from '../components/appName'
import { AppFooter } from './AppFooter'
import { AppNavbar } from './AppNavbar'

const USER = { username: 'analyst', displayName: 'Air quality analyst', roles: ['ANALYST'] }

describe('AppNavbar', () => {
  it('shows the app name and marks the current page', () => {
    render(<AppNavbar page="readings" onNavigate={vi.fn()} user={USER} onSignOut={vi.fn()} />)

    expect(APP_NAME).toBe('Manchester Air Pollution Tracker')
    expect(screen.getByRole('link', { name: APP_NAME })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Readings' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Air quality analyst')).toBeInTheDocument()
  })

  it('navigates and signs out', async () => {
    const onNavigate = vi.fn()
    const onSignOut = vi.fn()
    render(<AppNavbar page="dashboard" onNavigate={onNavigate} user={USER} onSignOut={onSignOut} />)

    await userEvent.click(screen.getByRole('button', { name: 'Import data' }))
    expect(onNavigate).toHaveBeenCalledWith('imports')

    await userEvent.click(screen.getByRole('link', { name: APP_NAME }))
    expect(onNavigate).toHaveBeenLastCalledWith('dashboard')

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })
})

describe('AppFooter', () => {
  it('credits clairetech.uk', () => {
    render(<AppFooter />)

    expect(screen.getByRole('contentinfo')).toHaveTextContent(APP_NAME)
    expect(screen.getByRole('link', { name: 'clairetech.uk' })).toHaveAttribute('href', 'https://clairetech.uk')
  })
})
