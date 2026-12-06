import { useCallback, useSyncExternalStore } from 'react'
import { DEFAULT_PAGE, hashFor, type Page, pageFromHash } from './pages'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

const currentPage = (): Page => pageFromHash(window.location.hash)
const serverPage = (): Page => DEFAULT_PAGE

/** The current page from the address bar, and a way to move to another one (which Back undoes). */
export function usePageRoute(): readonly [Page, (page: Page) => void] {
  const page = useSyncExternalStore(subscribe, currentPage, serverPage)
  const navigate = useCallback((next: Page) => {
    if (window.location.hash !== hashFor(next)) {
      window.location.hash = hashFor(next)
    }
    window.scrollTo({ top: 0 })
  }, [])
  return [page, navigate] as const
}
