import { IconChip } from '../components/Icon'

/** What happens to a file, in the order the server does it (see the importing module's ImportReadingsService). */
const STEPS = [
  { icon: 'file-earmark-arrow-up', title: 'Upload or link', text: 'A CSV export from AQMesh and VivaCity, up to 20 MB.' },
  { icon: 'list-check', title: 'Check the columns', text: 'The header row must hold every required column.' },
  { icon: 'shield-check', title: 'Validate each line', text: 'Lines with bad values are set aside with their reasons.' },
  { icon: 'database-check', title: 'Store new readings', text: 'Readings already stored are skipped, so re-imports are safe.' },
] as const

/** "How an import works": four numbered steps, in a row on wide screens and a column on phones. */
export function ImportSteps() {
  return (
    <section className="mb-4" aria-labelledby="import-steps-title">
      <h2 id="import-steps-title" className="visually-hidden">
        How an import works
      </h2>
      <ol className="import-steps list-unstyled mb-0">
        {STEPS.map((step, index) => (
          <li key={step.title} className="card step-card">
            <div className="card-body">
              <div className="step-head">
                <IconChip name={step.icon} />
                <span className="step-number" aria-hidden="true">
                  {index + 1}
                </span>
              </div>
              <h3 className="step-title">{step.title}</h3>
              <p className="step-text">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
