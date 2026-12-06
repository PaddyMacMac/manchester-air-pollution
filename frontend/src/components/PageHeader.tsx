import type { ReactNode } from 'react'
import { IconChip } from './Icon'

interface Props {
  readonly icon: string
  readonly title: string
  readonly lead: ReactNode
  /** An illustration shown on the right on wide screens; decorative. */
  readonly image?: { readonly src: string; readonly width: number; readonly height: number }
}

export function PageHeader({ icon, title, lead, image }: Props) {
  return (
    <header className="page-header">
      <IconChip name={icon} size="lg" />
      <div className="me-auto">
        <h1 className="page-title">{title}</h1>
        <p className="page-lead">{lead}</p>
      </div>
      {image && <img className="page-scene d-none d-lg-block" src={image.src} alt="" width={image.width} height={image.height} loading="lazy" />}
    </header>
  )
}
