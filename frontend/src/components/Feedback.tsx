import type { ReactNode } from 'react'
import { Alert, Button, Spinner } from 'react-bootstrap'
import { Icon } from './Icon'

export function Loading({ label = 'Loading…' }: { readonly label?: string }) {
  return (
    <div className="text-center text-secondary py-5" role="status">
      <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
      {label}
    </div>
  )
}

/** A request that failed, with the reason and an optional retry. */
export function ErrorAlert({ children, onRetry }: { readonly children: ReactNode; readonly onRetry?: () => void }) {
  return (
    <Alert variant="danger" className="d-flex align-items-center gap-2">
      <Icon name="exclamation-octagon" />
      <span className="me-auto">{children}</span>
      {onRetry && (
        <Button size="sm" variant="outline-danger" onClick={onRetry}>
          <Icon name="arrow-clockwise" className="me-1" />
          Try again
        </Button>
      )}
    </Alert>
  )
}

/** Shown in place of a chart or table when the filters match nothing. */
export function EmptyChart({ message = 'No readings match the current filters.' }: { readonly message?: string }) {
  return (
    <div className="empty-chart">
      <Icon name="funnel" />
      <span>{message}</span>
    </div>
  )
}
