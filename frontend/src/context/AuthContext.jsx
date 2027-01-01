import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  loginRequest,
  logoutRequest,
  meRequest,
  registerRequest,
  refreshRequest,
} from '../api/auth.js'
import { demoLoginRequest } from '../api/demo.js'
import {
  REFRESH_TOKEN_KEY,
  TOKEN_KEY,
  USER_KEY,
  clearStoredSession,
} from '../api/client.js'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(readStoredUser)
  const [initializing, setInitializing] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)),
  )

  const clearSession = useCallback(() => {
    clearStoredSession()
    setToken(null)
    setUser(null)
  }, [])

  // Keep React state in sync when the axios interceptor silently rotates an
  // expired access token in the background.
  useEffect(() => {
    function handleSessionRefreshed(event) {
      const data = event.detail
      if (data?.token) setToken(data.token)
      if (data?.user) setUser(data.user)
    }
    window.addEventListener('nexora:session-refreshed', handleSessionRefreshed)
    return () => window.removeEventListener('nexora:session-refreshed', handleSessionRefreshed)
  }, [])

  // Validate the stored token on first load and refresh the profile, so a
  // role change made by an admin is picked up on the next page refresh.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY) && !localStorage.getItem(REFRESH_TOKEN_KEY)) {
      return undefined
    }
    let cancelled = false
    meRequest()
      .then((profile) => {
        if (cancelled) return
        setUser(profile)
        localStorage.setItem(USER_KEY, JSON.stringify(profile))
      })
      .catch(() => {
        if (!cancelled) clearSession()
      })
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })
    return () => {
      cancelled = true
    }
  }, [clearSession])

  const applySession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    if (data.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY)
    }
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback(
    async (email, password, role) => {
      const data = await loginRequest(email, password, role)
      return applySession(data)
    },
    [applySession],
  )

  const register = useCallback(
    async (name, email, password) => {
      await registerRequest(name, email, password)
      const data = await loginRequest(email, password, 'REQUESTER')
      return applySession(data)
    },
    [applySession],
  )

  const demoLogin = useCallback(
    async (role) => {
      const data = await demoLoginRequest(role)
      return applySession(data)
    },
    [applySession],
  )

  const logout = useCallback(() => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    clearSession()
    if (refreshToken) {
      // Best-effort server-side revocation; the local session is already gone.
      logoutRequest(refreshToken).catch(() => {})
    }
  }, [clearSession])

  const refreshProfile = useCallback(async () => {
    const profile = await meRequest()
    setUser(profile)
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    return profile
  }, [])

  // Keeps the exported helper referenced for consumers that rotate tokens
  // explicitly (for example after a password change) without duplicating the
  // request code.
  const refreshSession = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!refreshToken) throw new Error('No refresh token available')
    const data = await refreshRequest(refreshToken)
    applySession(data)
    return data.user
  }, [applySession])

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(token && user),
      login,
      demoLogin,
      register,
      logout,
      refreshProfile,
      refreshSession,
    }),
    [user, token, initializing, login, demoLogin, register, logout, refreshProfile, refreshSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
