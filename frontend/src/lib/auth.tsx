import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, session, UNAUTHORIZED_EVENT, type User } from './api'

interface AuthState {
  token: string | null
  userId: string | null
  user: User | null
  signIn: (token: string, userId: string) => void
  signOut: () => void
}

const AuthContext = createContext<AuthState | null>(null)

const PENDING_KEY = 'pendingUserId'

/** The id of an account that registered but hasn't verified its email yet. */
export const pendingVerification = {
  get: () => sessionStorage.getItem(PENDING_KEY),
  set: (id: string) => sessionStorage.setItem(PENDING_KEY, id),
  clear: () => sessionStorage.removeItem(PENDING_KEY),
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(session.token)
  const [userId, setUserId] = useState(session.userId)
  const [user, setUser] = useState<User | null>(null)

  const signIn = useCallback((t: string, id: string) => {
    session.save(t, id)
    setToken(t)
    setUserId(id)
  }, [])

  const signOut = useCallback(() => {
    session.clear()
    setToken(null)
    setUserId(null)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    api.me().then((u) => !cancelled && setUser(u)).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, signOut)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, signOut)
  }, [signOut])

  const value = useMemo(() => ({ token, userId, user, signIn, signOut }), [token, userId, user, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
