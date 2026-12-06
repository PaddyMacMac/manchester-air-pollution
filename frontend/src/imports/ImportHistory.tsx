import { Badge, Button, Table } from 'react-bootstrap'
import type { ImportStatus, ImportSummary } from '../api/types'
import { ErrorAlert } from '../components/Feedback'
import { Icon } from '../components/Icon'
import { Panel } from '../components/Panel'
import type { Query } from '../hooks/useQuery'
import { formatDateTime, formatNumber } from '../lib/format'

const STATUS: Readonly<Record<ImportStatus, { readonly label: string; readonly icon: string; readonly variant: string }>> = {
  SUCCEEDED: { label: 'Succeeded', icon: 'check-circle-fill', variant: 'success' },
  COMPLETED_WITH_ERRORS: { label: 'With errors', icon: 'exclamation-triangle-fill', variant: 'warning' },
  FAILED: { label: 'Failed', icon: 'x-octagon-fill', variant: 'danger' },
}

export function ImportStatusBadge({ status, title }: { readonly status: ImportStatus; readonly title?: string }) {
  const { label, icon, variant } = STATUS[status]
  return (
    <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`} className={`border border-${variant}-subtle`} title={title}>
      <Icon name={icon} className="me-1" />
      {label}
    </Badge>
  )
}

export function ImportHistory({ query }: { readonly query: Query<readonly ImportSummary[]> }) {
  const entries = query.data ?? []
  return (
    <Panel
      icon="clock-history"
      title="Recent imports"
      busy={query.status === 'loading'}
      actions={
        <Button size="sm" variant="outline-secondary" onClick={query.reload}>
          <Icon name="arrow-clockwise" className="me-1" />
          Refresh
        </Button>
      }
    >
      {query.status === 'error' && (
        <div className="px-3">
          <ErrorAlert onRetry={query.reload}>The import history could not be loaded: {query.error}</ErrorAlert>
        </div>
      )}
      {/* A phone gets one block per import; wider screens get the table. */}
      <ul className="list-unstyled mb-0 d-sm-none">
        {entries.map((entry) => (
          <li key={entry.importId} className="import-item">
            <div className="import-item-head">
              <p className="import-item-source" title={entry.sourceName}>
                <Icon name={entry.sourceType === 'URL' ? 'link-45deg' : 'file-earmark-text'} className="me-1" />
                {entry.sourceName}
              </p>
              <ImportStatusBadge status={entry.status} title={entry.failureReason ?? undefined} />
            </div>
            <p className="import-item-meta">
              {formatDateTime(entry.startedAt)} · {entry.requestedBy}
            </p>
            <p className="import-item-counts">
              <span>{formatNumber(entry.rowsRead, 0)} lines</span>
              <span>{formatNumber(entry.rowsInserted, 0)} stored</span>
              <span>{formatNumber(entry.rowsDuplicate, 0)} duplicates</span>
              <span>{formatNumber(entry.rowsRejected, 0)} rejected</span>
            </p>
            {/* A tooltip cannot be read on a touch screen, so the reason is written out. */}
            {entry.failureReason && <p className="import-item-reason">{entry.failureReason}</p>}
          </li>
        ))}
        {query.status === 'ready' && entries.length === 0 && (
          <li className="text-center text-secondary py-4">
            <Icon name="inbox" className="me-2" />
            Nothing imported yet.
          </li>
        )}
      </ul>
      <Table responsive size="sm" hover className="tabular align-middle mb-0 import-table">
        <thead>
          <tr>
            <th scope="col">Started (UK)</th>
            <th scope="col">Source</th>
            <th scope="col">By</th>
            <th scope="col">Result</th>
            <th scope="col" className="text-end">
              Lines
            </th>
            <th scope="col" className="text-end">
              Stored
            </th>
            <th scope="col" className="text-end">
              Duplicates
            </th>
            <th scope="col" className="text-end">
              Rejected
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.importId}>
              <td className="text-nowrap">{formatDateTime(entry.startedAt)}</td>
              <td className="text-truncate source-cell" title={entry.sourceName}>
                <Icon name={entry.sourceType === 'URL' ? 'link-45deg' : 'file-earmark-text'} className="me-1" />
                {entry.sourceName}
              </td>
              <td>{entry.requestedBy}</td>
              <td>
                <ImportStatusBadge status={entry.status} title={entry.failureReason ?? undefined} />
              </td>
              <td className="text-end">{formatNumber(entry.rowsRead, 0)}</td>
              <td className="text-end">{formatNumber(entry.rowsInserted, 0)}</td>
              <td className="text-end">{formatNumber(entry.rowsDuplicate, 0)}</td>
              <td className="text-end">{formatNumber(entry.rowsRejected, 0)}</td>
            </tr>
          ))}
          {query.status === 'ready' && entries.length === 0 && (
            <tr>
              <td colSpan={8} className="text-center text-secondary py-4">
                <Icon name="inbox" className="me-2" />
                Nothing imported yet.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </Panel>
  )
}
