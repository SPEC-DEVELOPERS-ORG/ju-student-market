import { useState } from 'react'
import type { ReactNode } from 'react'
import { SessionContext, type Session } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)

  return (
    <SessionContext.Provider value={{ session, setSession, clearSession: () => setSession(null) }}>
      {children}
    </SessionContext.Provider>
  )
}
