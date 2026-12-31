import api from './client.js'

export async function loginRequest(email, password, role) {
  const payload = role ? { email, password, role } : { email, password }
  const { data } = await api.post('/auth/login', payload)
  return data
}

export async function registerRequest(name, email, password) {
  const { data } = await api.post('/auth/register', { name, email, password })
  return data
}

export async function refreshRequest(refreshToken) {
  const { data } = await api.post('/auth/refresh', { refreshToken })
  return data
}

export async function logoutRequest(refreshToken) {
  await api.post('/auth/logout', { refreshToken })
}

export async function meRequest() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function changePassword(currentPassword, newPassword) {
  await api.post('/auth/change-password', { currentPassword, newPassword })
}
