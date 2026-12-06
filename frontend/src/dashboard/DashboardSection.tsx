import type { ReactNode } from 'react'

interface Props {
  readonly id: string
  /** The question the section answers, e.g. "Is the air safe?". */
  readonly title: string
  /** One sentence on what the section shows and how to read it. */
  readonly lead: ReactNode
  readonly children: ReactNode
}

/** A part of the dashboard that answers one question, with the charts that answer it. */
export function DashboardSection({ id, title, lead, children }: Props) {
  return (
    <section className="dashboard-section" aria-labelledby={id}>
      <div className="section-head">
        <h2 id={id} className="section-title">
          {title}
        </h2>
        <p className="section-lead">{lead}</p>
      </div>
      {children}
    </section>
  )
}
