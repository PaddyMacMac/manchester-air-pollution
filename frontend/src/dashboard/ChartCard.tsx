import { type ReactNode, useId, useState } from 'react'
import { Card, ToggleButton, ToggleButtonGroup } from 'react-bootstrap'
import { Icon } from '../components/Icon'
import { Panel, type PanelProps } from '../components/Panel'

type View = 'chart' | 'table'

interface Props extends Omit<PanelProps, 'className' | 'headingLevel'> {
  /** The same data as a table: every chart has an accessible twin. */
  readonly table: () => ReactNode
  /** Above the chart or table, whichever is shown: controls that belong with it. */
  readonly top?: ReactNode
}

/** A panel that shows a chart, or the same figures as a table. */
export function ChartCard({ icon, title, subtitle, actions, busy, table, top, children }: Props) {
  const [view, setView] = useState<View>('chart')
  const name = useId()

  const viewSwitch = (
    <ToggleButtonGroup type="radio" name={name} size="sm" value={view} onChange={(next: View) => setView(next)} aria-label="Show as">
      <ToggleButton id={`${name}-chart`} value="chart" variant="outline-secondary" title="Show as chart">
        <Icon name="bar-chart-line" />
        <span className="visually-hidden">Chart</span>
      </ToggleButton>
      <ToggleButton id={`${name}-table`} value="table" variant="outline-secondary" title="Show as table">
        <Icon name="table" />
        <span className="visually-hidden">Table</span>
      </ToggleButton>
    </ToggleButtonGroup>
  )

  return (
    <Panel
      icon={icon}
      title={title}
      subtitle={subtitle}
      busy={busy}
      headingLevel={3}
      className="h-100"
      actions={
        <>
          {actions}
          {viewSwitch}
        </>
      }
    >
      <Card.Body className="pt-2">
        {top}
        {view === 'chart' ? children : <div className="table-responsive chart-table">{table()}</div>}
      </Card.Body>
    </Panel>
  )
}
