import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import * as authApi from '../api/auth-api'
import { setSessionExpiredHandler } from '../api/client'
import type { User } from '../types/api'

const SESSION_STORAGE_KEY = 'etb.session'

type StoredSession = {
  token: string
  user: User
}

type AuthContextValue = {
  user: User | null
  token: string | null
  isAdmin: boolean
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isValidUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'USER' || candidate.role === 'ADMIN')
  )
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as { token?: unknown }).token === 'string' &&
      (parsed as { token: string }).token.length > 0 &&
      isValidUser((parsed as { user?: unknown }).user)
    ) {
      return parsed as StoredSession
    }
    return null
  } catch {
    return null
  }
}

function writeStoredSession(session: StoredSession): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() =>
    readStoredSession(),
  )
  const [sessionExpired, setSessionExpired] = useState(false)

  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearStoredSession()
      setSession(null)
      setSessionExpired(true)
    })

    return () => {
      setSessionExpiredHandler(null)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await authApi.login({ email, password })
    const nextSession: StoredSession = {
      token: result.token,
      user: result.user,
    }
    writeStoredSession(nextSession)
    setSession(nextSession)
    setSessionExpired(false)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await authApi.register({ name, email, password })
      await login(email, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    clearStoredSession()
    setSession(null)
    setSessionExpired(false)
  }, [])

  const value: AuthContextValue = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    isAdmin: session?.user.role === 'ADMIN',
    sessionExpired,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
