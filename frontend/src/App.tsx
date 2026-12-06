import { useEffect, useState } from 'react'
import { Container } from 'react-bootstrap'
import type { CurrentUser } from './api/types'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { LoginPage } from './auth/LoginPage'
import { ErrorAlert, Loading } from './components/Feedback'
import { DashboardPage } from './dashboard/DashboardPage'
import { type FilterSettings, withKnownLocations } from './filters/settings'
import { browserStorage, loadSettings, saveSettings } from './filters/storedSettings'
import { useCatalog } from './dashboard/useCatalog'
import { ImportPage } from './imports/ImportPage'
import { AppFooter } from './layout/AppFooter'
import { AppNavbar } from './layout/AppNavbar'
import { usePageRoute } from './layout/usePageRoute'
import { ReadingsPage } from './readings/ReadingsPage'

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}

function Shell() {
  const { state, logout } = useAuth()
  return state.status === 'signed-in' ? <SignedIn user={state.user} onSignOut={logout} /> : <LoginPage />
}

function SignedIn({ user, onSignOut }: { readonly user: CurrentUser; readonly onSignOut: () => void }) {
  const [page, setPage] = usePageRoute()
  // The search and filters are remembered in this browser, so a return visit opens where the last one ended.
  const [settings, setSettings] = useState<FilterSettings>(() => loadSettings(browserStorage()))
  useEffect(() => saveSettings(browserStorage(), settings), [settings])
  // Bumped after each import that stored data, so every view loads again.
  const [dataVersion, setDataVersion] = useState(0)
  const catalog = useCatalog(dataVersion)
  // The next person to sign in starts on the dashboard, not on the page this session ended on.
  const signOut = () => {
    setPage('dashboard')
    onSignOut()
  }

  const content = () => {
    if (page === 'imports') {
      return <ImportPage onImported={() => setDataVersion((version) => version + 1)} />
    }
    if (!catalog.data) {
      return catalog.status === 'error' ? (
        <ErrorAlert onRetry={catalog.reload}>The dashboard could not reach the server: {catalog.error}</ErrorAlert>
      ) : (
        <Loading />
      )
    }
    const shared = { catalog: catalog.data, settings: withKnownLocations(settings, catalog.data.sensors), onSettingsChange: setSettings, dataVersion }
    return page === 'dashboard' ? <DashboardPage {...shared} onGoToImport={() => setPage('imports')} onGoToReadings={() => setPage('readings')} /> : <ReadingsPage {...shared} />
  }

  return (
    <>
      <AppNavbar page={page} onNavigate={setPage} user={user} onSignOut={signOut} />
      <Container as="main" fluid="xxl" className="py-4 flex-grow-1">
        {content()}
      </Container>
      <AppFooter />
    </>
  )
}
