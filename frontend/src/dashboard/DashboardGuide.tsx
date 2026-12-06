import type { ReactNode } from 'react'
import { Button, Card } from 'react-bootstrap'
import { IconChip } from '../components/Icon'

interface Props {
  readonly onGoToReadings: () => void
  readonly onGoToImport: () => void
}

/** Four steps that say what the dashboard is for and how to use it, for a first-time visitor. */
export function DashboardGuide({ onGoToReadings, onGoToImport }: Props) {
  return (
    <Card as="section" className="dashboard-guide mb-4" aria-labelledby="guide-title">
      <Card.Body>
        <h2 id="guide-title" className="guide-title">
          How to use this dashboard
        </h2>
        <ol className="guide-steps">
          <Step number={1} icon="sliders2" title="Choose what to look at">
            Pick a pollutant, or traffic or weather, then the places and dates in <strong>Search and filter</strong>. Every chart
            follows your choice.
          </Step>
          <Step number={2} icon="heart-pulse" title="See if the air is safe">
            Each reading is graded <strong>safe</strong>, <strong>warning</strong> or <strong>high</strong> against the WHO 2021
            guidelines or the UK Daily Air Quality Index.
          </Step>
          <Step number={3} icon="graph-up" title="See when and where it peaks">
            Compare the sites over time, together or one by one, find them on the map, and see which hours of the day are worst.
          </Step>
          <Step number={4} icon="table" title="Dig into the data">
            Browse and download every reading on{' '}
            <Button variant="link" className="guide-link" onClick={onGoToReadings}>
              Readings
            </Button>
            , or add new CSV files on{' '}
            <Button variant="link" className="guide-link" onClick={onGoToImport}>
              Import data
            </Button>
            .
          </Step>
        </ol>
      </Card.Body>
    </Card>
  )
}

function Step({ number, icon, title, children }: { readonly number: number; readonly icon: string; readonly title: string; readonly children: ReactNode }) {
  return (
    <li className="guide-step">
      <IconChip name={icon} />
      <div className="guide-step-text">
        <h3 className="guide-step-title">
          <span className="guide-step-number">{number}</span>
          {title}
        </h3>
        <p className="guide-step-body">{children}</p>
      </div>
    </li>
  )
}
