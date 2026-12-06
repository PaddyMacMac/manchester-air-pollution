import { Button, Container, Nav, Navbar } from 'react-bootstrap'
import { DEMO_MODE } from '../api'
import type { CurrentUser } from '../api/types'
import { APP_NAME } from '../components/appName'
import { BrandLogo, Wordmark } from '../components/Brand'
import { Icon } from '../components/Icon'
import { hashFor, type Page } from './pages'

export type { Page } from './pages'

/** Outline icons; the current page shows the filled version of its icon. */
const NAV_ITEMS: ReadonlyArray<{ readonly page: Page; readonly label: string; readonly icon: string }> = [
  { page: 'dashboard', label: 'Dashboard', icon: 'grid-1x2' },
  { page: 'readings', label: 'Readings', icon: 'clipboard-data' },
  { page: 'imports', label: 'Import data', icon: 'cloud-arrow-up' },
]

interface Props {
  readonly page: Page
  readonly onNavigate: (page: Page) => void
  readonly user: CurrentUser
  readonly onSignOut: () => void
}

export function AppNavbar({ page, onNavigate, user, onSignOut }: Props) {
  return (
    <Navbar expand="lg" sticky="top" collapseOnSelect className="app-navbar" onSelect={(key) => key && onNavigate(key as Page)}>
      <Container fluid="xxl">
        <Navbar.Brand
          href={hashFor('dashboard')}
          aria-label={APP_NAME}
          onClick={(event) => {
            event.preventDefault()
            onNavigate('dashboard')
          }}
        >
          <BrandLogo size={40} className="brand-logo" />
          <Wordmark />
          {DEMO_MODE && (
            <span className="preview-pill" title="Preview: the data stays in this browser">
              <Icon name="eye" />
              <span className="d-none d-sm-inline ms-1">Preview</span>
            </span>
          )}
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-nav" />
        <Navbar.Collapse id="main-nav">
          <Nav activeKey={page} className="me-auto ms-lg-4 gap-lg-1">
            {NAV_ITEMS.map((item) => {
              const current = item.page === page
              return (
                <Nav.Link key={item.page} as="button" eventKey={item.page} aria-current={current ? 'page' : undefined}>
                  <Icon name={current ? `${item.icon}-fill` : item.icon} className="me-2" />
                  {item.label}
                </Nav.Link>
              )
            })}
          </Nav>
          <div className="d-flex align-items-center gap-3 py-2 py-lg-0">
            <span className="user-chip">
              <Icon name="person-circle" className="me-2" />
              {user.displayName}
            </span>
            <Button size="sm" variant="outline-secondary" onClick={onSignOut}>
              <Icon name="box-arrow-right" className="me-1" />
              Sign out
            </Button>
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  )
}
