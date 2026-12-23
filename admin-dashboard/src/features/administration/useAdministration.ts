import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../../shared/session'

export function useAdministrationAccess() {
  const { session } = useSession()
  if (session?.user.role === 'SUPER_ADMIN') return { mode: 'live' as const, token: session.token }
  if (!session && import.meta.env.DEV) return { mode: 'sample' as const, token: '' }
  return { mode: 'blocked' as const, token: '' }
}

export function useAdministrationQuery<T>(load: (signal: AbortSignal) => Promise<T>, enabled: boolean) {
  const [result, setResult] = useState<{
    load: (signal: AbortSignal) => Promise<T>
    revision: number
    data: T | null
    error: string | null
  } | null>(null)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ load, revision, data, error: null })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setResult({
          load,
          revision,
          data: null,
          error: error instanceof Error ? error.message : 'Unable to load the requested data.',
        })
      }
    })
    return () => controller.abort()
  }, [enabled, load, revision])

  const current = enabled && result?.load === load && result.revision === revision ? result : null
  return { data: current?.data ?? null, error: current?.error ?? null, loading: enabled && !current, refresh }
}
