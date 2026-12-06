import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** A request's state as plain data. `data` is the latest answer, kept while a newer request runs. */
export type QueryState<T> =
  | { readonly status: 'loading'; readonly data?: T }
  | { readonly status: 'ready'; readonly data: T }
  | { readonly status: 'error'; readonly error: string; readonly data?: T }

export type Query<T> = QueryState<T> & { readonly reload: () => void }

interface Settled<T> {
  readonly key: string
  readonly data?: T
  readonly error?: string
}

/**
 * Runs `load` when `key` changes, or on `reload`, and reports the result as a QueryState.
 * Answers to an older key are dropped, so a quick change of filters never shows a stale result.
 */
export function useQuery<T>(key: string, load: () => Promise<T>): Query<T> {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const latestLoad = useRef(load)
  const requestKey = `${attempt}|${key}`

  useLayoutEffect(() => {
    latestLoad.current = load
  })

  useEffect(() => {
    let current = true
    latestLoad.current().then(
      (data) => current && setSettled({ key: requestKey, data }),
      (failure: unknown) =>
        current && setSettled((previous) => ({ key: requestKey, data: previous?.data, error: messageOf(failure) })),
    )
    return () => {
      current = false
    }
  }, [requestKey])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  if (settled?.key !== requestKey) {
    return { status: 'loading', data: settled?.data, reload }
  }
  if (settled.error !== undefined) {
    return { status: 'error', error: settled.error, data: settled.data, reload }
  }
  return { status: 'ready', data: settled.data as T, reload }
}

export function messageOf(failure: unknown): string {
  return failure instanceof Error ? failure.message : String(failure)
}
