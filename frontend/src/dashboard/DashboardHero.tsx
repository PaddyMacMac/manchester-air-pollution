import { Button } from 'react-bootstrap'
import hero from '../assets/hero-manchester.webp'
import { Icon } from '../components/Icon'
import { formatNumber } from '../lib/format'

interface Props {
  readonly readings: number
  readonly sites: number
  readonly onBrowseReadings: () => void
  readonly onImport: () => void
}

/** The dashboard's opening: what the app is for, what the data covers, and where to go next. */
export function DashboardHero({ readings, sites, onBrowseReadings, onImport }: Props) {
  return (
    <section className="hero-banner" aria-labelledby="dashboard-title">
      <img className="hero-banner-image" src={hero} alt="" width={1920} height={816} fetchPriority="high" />
      <div className="hero-banner-content">
        <p className="hero-eyebrow">
          <Icon name="broadcast-pin" className="me-2" />
          <span>AQMesh air quality · VivaCity traffic</span>
        </p>
        <h1 id="dashboard-title" className="hero-title">
          How clean is Manchester&rsquo;s roadside air?
        </h1>
        <p className="hero-lead">
          This dashboard follows air pollution and traffic at {sites} roadside sites across Manchester and Salford, and grades
          every reading safe, warning or high against health guidelines.
        </p>
        <ul className="hero-facts" aria-label="What the data covers">
          <li>
            <strong>{formatNumber(readings, 0)}</strong> readings
          </li>
          <li>
            <strong>{sites}</strong> roadside sites
          </li>
        </ul>
        <div className="hero-actions">
          <Button onClick={onBrowseReadings}>
            <Icon name="clipboard-data" className="me-2" />
            Browse readings
          </Button>
          <Button variant="outline-primary" onClick={onImport}>
            <Icon name="cloud-arrow-up" className="me-2" />
            Import data
          </Button>
        </div>
      </div>
    </section>
  )
}
