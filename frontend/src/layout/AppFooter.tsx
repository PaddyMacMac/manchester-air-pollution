import { Container } from 'react-bootstrap'
import { APP_NAME } from '../components/appName'
import { BrandLogo } from '../components/Brand'
import { Icon } from '../components/Icon'

const ABOUT_THE_DATA = [
  { icon: 'cloud-haze2', text: 'Air quality from AQMesh pods' },
  { icon: 'car-front', text: 'Traffic from VivaCity sensors' },
  { icon: 'heart-pulse', text: 'Graded with WHO and UK guidelines' },
  { icon: 'clock', text: 'Times in UK time' },
] as const

/** Shown on every page, including sign-in: what the app is, where its data comes from, and who built it. */
export function AppFooter() {
  return (
    <footer className="app-footer">
      <Container fluid="xxl" className="app-footer-inner">
        <p className="app-footer-brand">
          <BrandLogo size={32} className="app-footer-logo" />
          <strong>{APP_NAME}</strong>
        </p>
        <p className="app-footer-about">Roadside air pollution and traffic across Manchester and Salford, graded against health guidelines.</p>
        <ul className="app-footer-sources" aria-label="About the data">
          {ABOUT_THE_DATA.map((item) => (
            <li key={item.icon}>
              <Icon name={item.icon} />
              {item.text}
            </li>
          ))}
        </ul>
        <p className="app-footer-credit">
          Built by{' '}
          <a href="https://clairetech.uk" target="_blank" rel="noreferrer">
            clairetech.uk
          </a>
        </p>
      </Container>
    </footer>
  )
}
