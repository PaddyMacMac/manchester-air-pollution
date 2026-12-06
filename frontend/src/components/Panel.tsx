import { type ReactNode, useId } from 'react'
import { Card } from 'react-bootstrap'
import { IconChip } from './Icon'

export interface PanelProps {
  readonly icon: string
  readonly title: ReactNode
  readonly subtitle?: ReactNode
  /** Controls on the right of the header, e.g. a picker or a refresh button. */
  readonly actions?: ReactNode
  /** Marks the panel busy while newer data loads. */
  readonly busy?: boolean
  readonly className?: string
  /** 2 on pages whose panels sit straight under the page title; 3 under a section heading. */
  readonly headingLevel?: 2 | 3
  /** A Card.Body, a table, or both. */
  readonly children: ReactNode
}

/** A card with an icon, a title and optional controls: every panel in the app. */
export function Panel({ icon, title, subtitle, actions, busy = false, className, headingLevel = 2, children }: PanelProps) {
  const titleId = useId()
  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  return (
    <Card as="section" className={className} aria-labelledby={titleId} aria-busy={busy}>
      <Card.Header className="panel-header">
        <IconChip name={icon} />
        <div className="panel-heading">
          <Heading id={titleId} className="panel-title">
            {title}
          </Heading>
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="panel-actions">{actions}</div>}
      </Card.Header>
      {children}
    </Card>
  )
}
