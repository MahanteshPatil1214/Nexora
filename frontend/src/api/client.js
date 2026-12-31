import axios from 'axios'

export const TOKEN_KEY = 'nexora_token'
export const REFRESH_TOKEN_KEY = 'nexora_refresh_token'
export const USER_KEY = 'nexora_user'

// In development Vite proxies /api to the Spring Boot server, so the default
// relative base URL works without CORS. Set VITE_API_URL to call the backend
// directly (for example http://localhost:8080/api).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

let refreshPromise = null

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) {
    throw new Error('No refresh token available')
  }
  if (!refreshPromise) {
    const base = (api.defaults.baseURL || '').replace(/\/$/, '')
    refreshPromise = axios
      .post(`${base}/auth/refresh`, { refreshToken })
      .then(({ data }) => {
        localStorage.setItem(TOKEN_KEY, data.token)
        if (data.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
        }
        if (data.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user))
        }
        window.dispatchEvent(new CustomEvent('nexora:session-refreshed', { detail: data }))
        return data.token
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status
    const original = error.config || {}
    const url = original.url || ''
    const isAuthCall =
      url.startsWith('/auth/login') ||
      url.startsWith('/auth/register') ||
      url.startsWith('/auth/refresh') ||
      url.startsWith('/auth/logout')

    if (status === 401 && !isAuthCall) {
      if (!original._retry) {
        original._retry = true
        try {
          const token = await refreshAccessToken()
          original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` }
          return await api(original)
        } catch {
          // Refresh failed or the rotated token was also rejected.
        }
      }
      clearStoredSession()
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api
