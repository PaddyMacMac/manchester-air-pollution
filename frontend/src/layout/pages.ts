/** The three screens behind sign-in. Each has its own address (#/readings), so refresh and Back work. */
export type Page = 'dashboard' | 'readings' | 'imports'

export const PAGES: readonly Page[] = ['dashboard', 'readings', 'imports']

export const DEFAULT_PAGE: Page = 'dashboard'

/** "#/readings" → readings; anything unknown → the dashboard. */
export function pageFromHash(hash: string): Page {
  const name = hash.replace(/^#\/?/, '')
  return PAGES.find((page) => page === name) ?? DEFAULT_PAGE
}

export function hashFor(page: Page): string {
  return `#/${page}`
}
