import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError, api, setUnauthorizedHandler, tokenStore } from '../api/client'
import type { User } from '../api/types'

interface AuthState {
  user: User | null
  initialising: boolean
  notice: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearNotice: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [initialising, setInitialising] = useState(() => !!tokenStore.get())
  const [notice, setNotice] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const endSession = useCallback(
    (message: string | null) => {
      tokenStore.clear()
      setUser(null)
      queryClient.clear()
      setNotice(message)
    },
    [queryClient],
  )

  // Any 401 (expired token, access removed, password reset) signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(() => endSession('Your session ended. Please sign in again.'))
    return () => setUnauthorizedHandler(null)
  }, [endSession])

  // Restore the session after a page reload.
  useEffect(() => {
    if (!tokenStore.get()) return
    api<User>('/api/auth/me/')
      .then(setUser)
      .catch((error) => {
        // Only a 401 means the token is bad. A network error or a request aborted by
        // navigating away must not discard a valid session.
        if (error instanceof ApiError && error.status === 401) tokenStore.clear()
        else setNotice('Could not reach the server to restore your session. Please sign in again.')
      })
      .finally(() => setInitialising(false))
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const result = await api<{ token: string; user: User }>('/api/auth/login/', {
      body: { username, password },
      auth: false,
    })
    tokenStore.set(result.token)
    setNotice(null)
    setUser(result.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout/', { method: 'POST' })
    } catch {
      // Signing out locally is enough if the server is unreachable.
    }
    endSession(null)
  }, [endSession])

  const value = useMemo(
    () => ({ user, initialising, notice, login, logout, clearNotice: () => setNotice(null) }),
    [user, initialising, notice, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
