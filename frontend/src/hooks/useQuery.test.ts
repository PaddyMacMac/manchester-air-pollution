import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useQuery } from './useQuery'

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, resolve, reject }
}

describe('useQuery', () => {
  it('reports loading, then the data', async () => {
    const answer = deferred<string>()
    const { result } = renderHook(() => useQuery('a', () => answer.promise))
    expect(result.current.status).toBe('loading')

    await act(async () => answer.resolve('ready'))
    expect(result.current).toMatchObject({ status: 'ready', data: 'ready' })
  })

  it('keeps the previous data while a new key loads, and drops answers to an old key', async () => {
    const answers: Record<string, ReturnType<typeof deferred<string>>> = { a: deferred(), b: deferred(), c: deferred() }
    const { result, rerender } = renderHook(({ key }) => useQuery(key, () => answers[key].promise), { initialProps: { key: 'a' } })
    await act(async () => answers.a.resolve('first'))

    rerender({ key: 'b' })
    expect(result.current).toMatchObject({ status: 'loading', data: 'first' })
    rerender({ key: 'c' })
    await act(async () => answers.c.resolve('third'))
    await act(async () => answers.b.resolve('second, too late'))
    expect(result.current).toMatchObject({ status: 'ready', data: 'third' })
  })

  it('reports a failure with its message, and loads again on reload', async () => {
    let attempt = 0
    const { result } = renderHook(() =>
      useQuery('a', () => (++attempt === 1 ? Promise.reject(new Error('Server down')) : Promise.resolve('back'))),
    )
    await waitFor(() => expect(result.current).toMatchObject({ status: 'error', error: 'Server down' }))

    act(() => result.current.reload())
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', data: 'back' }))
  })
})
