import { Alert, Card, Col, Row, Table } from 'react-bootstrap'
import type { ImportOutcome, ImportReport } from '../api/types'
import { Icon, IconChip } from '../components/Icon'
import { formatDateTime } from '../lib/format'
import { ImportStatusBadge } from './ImportHistory'
import { importCounts } from './importModel'

/** What an import did: counts first, then every rejected line with its reasons. */
export function ImportOutcomeCard({ outcome }: { readonly outcome: ImportOutcome }) {
  if (outcome.kind === 'failed') {
    return (
      <Alert variant="danger" className="mb-4">
        <Alert.Heading as="h2" className="h6 mb-1">
          <Icon name="x-octagon-fill" className="me-2" />
          {outcome.title}: {outcome.sourceName}
        </Alert.Heading>
        <p className="mb-0">{outcome.detail}</p>
      </Alert>
    )
  }
  return <CompletedImport report={outcome.report} />
}

function CompletedImport({ report }: { readonly report: ImportReport }) {
  return (
    <Card as="section" className="mb-4 import-outcome" aria-labelledby="import-outcome-title" role="status">
      <Card.Body>
        <h2 id="import-outcome-title" className="h6 mb-1 d-flex flex-wrap align-items-center gap-2">
          <ImportStatusBadge status={report.status} />
          {report.sourceName}
        </h2>
        <p className="small text-secondary mb-3">
          {report.sensorIds.length} {report.sensorIds.length === 1 ? 'site' : 'sites'}
          {report.firstReadingAt && ` · readings from ${formatDateTime(report.firstReadingAt)} to ${formatDateTime(report.lastReadingAt)}`}
        </p>
        <Row xs={2} md={4} className="g-3 mb-2">
          {importCounts(report).map((count) => (
            <Col key={count.label}>
              <div className="import-count" role="group" aria-label={count.label}>
                <div className="kpi-head">
                  <IconChip name={count.icon} size="sm" />
                  <span className="kpi-label">{count.label}</span>
                </div>
                <div className="kpi-value">{count.value}</div>
              </div>
            </Col>
          ))}
        </Row>
        {report.errors.length > 0 && (
          <>
            <h3 className="h6 mt-4">
              <Icon name="list-ul" className="me-2" />
              Rejected lines
            </h3>
            <Table responsive size="sm" className="error-table mb-0">
              <thead>
                <tr>
                  <th scope="col" className="text-end">
                    Line
                  </th>
                  <th scope="col">Problems</th>
                </tr>
              </thead>
              <tbody>
                {report.errors.map((error) => (
                  <tr key={error.lineNumber}>
                    <td className="text-end tabular">{error.lineNumber}</td>
                    <td>
                      <ul className="list-unstyled mb-0">
                        {error.messages.map((message) => (
                          <li key={message}>{message}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {report.errorsTruncated && (
              <p className="small text-secondary mt-2 mb-0">
                Showing the first {report.errors.length} of {report.rowsRejected} rejected lines.
              </p>
            )}
          </>
        )}
      </Card.Body>
    </Card>
  )
}
