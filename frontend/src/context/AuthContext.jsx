import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { loginRequest, meRequest, registerRequest } from '../api/auth.js'
import { TOKEN_KEY, USER_KEY } from '../api/client.js'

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
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
  }, [])

  // Validate the stored token on first load and refresh the profile, so a
  // role change made by an admin is picked up on the next page refresh.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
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

  const refreshProfile = useCallback(async () => {
    const profile = await meRequest()
    setUser(profile)
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    return profile
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout: clearSession,
      refreshProfile,
    }),
    [user, token, initializing, login, register, clearSession, refreshProfile],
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
