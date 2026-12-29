import { createContext, useContext } from 'react'

export type AccountRole = 'STUDENT' | 'SUPER_ADMIN' | 'BUSINESS_ADVERTISER'
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'

export interface Session {
  token: string
  expiresAt: string
  user: {
    id: string
    role: AccountRole
    verificationStatus: VerificationStatus | null
  }
}

interface SessionState {
  session: Session | null
  setSession: (session: Session) => void
  clearSession: () => void
}

export const SessionContext = createContext<SessionState | null>(null)

export function useSession() {
  const state = useContext(SessionContext)
  if (!state) throw new Error('useSession requires SessionProvider')
  return state
}
