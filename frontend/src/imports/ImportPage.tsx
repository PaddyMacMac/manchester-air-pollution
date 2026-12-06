import { useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import illustration from '../assets/import-illustration.webp'
import { api } from '../api'
import type { ImportOutcome } from '../api/types'
import { ErrorAlert } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { messageOf, useQuery } from '../hooks/useQuery'
import { FileImportCard, UrlImportCard } from './ImportForms'
import { ImportHistory } from './ImportHistory'
import { type ImportState, storedReadings } from './importModel'
import { ImportOutcomeCard } from './ImportOutcomeCard'
import { ImportSteps } from './ImportSteps'

interface Props {
  /** Called after an import stored data, so the dashboard and filters load again. */
  readonly onImported: () => void
}

export function ImportPage({ onImported }: Props) {
  const [state, setState] = useState<ImportState>({ kind: 'idle' })
  const history = useQuery('history', () => api.importHistory(20))
  const running = state.kind === 'running' ? state.source : undefined

  const run = async (source: 'file' | 'url', task: () => Promise<ImportOutcome>) => {
    setState({ kind: 'running', source })
    try {
      const outcome = await task()
      setState({ kind: 'finished', outcome })
      if (storedReadings(outcome)) {
        onImported()
      }
    } catch (failure) {
      setState({ kind: 'failed', message: messageOf(failure) })
    } finally {
      history.reload()
    }
  }

  return (
    <>
      <PageHeader
        icon="cloud-arrow-up"
        title="Import data"
        image={{ src: illustration, width: 900, height: 669 }}
        lead="Add CSV files of AQMesh air-quality and VivaCity traffic readings. Each line is validated, cleaned and stored in the normalised PostgreSQL tables; readings already stored are skipped."
      />
      <ImportSteps />
      <Row className="g-4 mb-4">
        <Col lg={7}>
          <FileImportCard running={running} onImport={(file) => run('file', () => api.importFile(file))} />
        </Col>
        <Col lg={5}>
          <UrlImportCard running={running} onImport={(url) => run('url', () => api.importUrl(url))} />
        </Col>
      </Row>
      {state.kind === 'failed' && <ErrorAlert>{state.message}</ErrorAlert>}
      {state.kind === 'finished' && <ImportOutcomeCard outcome={state.outcome} />}
      <ImportHistory query={history} />
    </>
  )
}
