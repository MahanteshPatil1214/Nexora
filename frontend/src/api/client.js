import axios from 'axios'

export const TOKEN_KEY = 'nexora_token'
export const USER_KEY = 'nexora_user'

// In development Vite proxies /api to the Spring Boot server, so the default
// relative base URL works without CORS. Set VITE_API_URL to call the backend
// directly (for example http://localhost:8080/api).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthCall = url.startsWith('/auth/login') || url.startsWith('/auth/register')
    if (status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api
