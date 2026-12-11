import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './supabase'

/** Minimal data loader: loading/error/data with a reload. Ignores stale responses. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)

  const run = useCallback(async (quiet = false) => {
    const id = ++seq.current
    if (!quiet) setLoading(true)
    setError(null)
    try {
      const result = await fn()
      if (id === seq.current) setData(result)
    } catch (e) {
      if (id === seq.current) setError(errorMessage(e))
    } finally {
      if (id === seq.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { run() }, [run])
  return { data, error, loading, reload: run, setData }
}

/** Throws the Supabase error so useAsync / callers can show it. */
export function must<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw res.error
  return res.data as T
}
