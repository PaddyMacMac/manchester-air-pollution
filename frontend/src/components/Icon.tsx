/** A Bootstrap icon by name ("graph-up"). Decorative: the text beside it carries the meaning. */
export function Icon({ name, className }: { readonly name: string; readonly className?: string }) {
  return <i className={className ? `bi bi-${name} ${className}` : `bi bi-${name}`} aria-hidden="true" />
}

/** An icon in a rounded tile, beside panel titles and in page headers. */
export function IconChip({ name, size = 'md' }: { readonly name: string; readonly size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`icon-chip icon-chip-${size}`} aria-hidden="true">
      <i className={`bi bi-${name}`} />
    </span>
  )
}
