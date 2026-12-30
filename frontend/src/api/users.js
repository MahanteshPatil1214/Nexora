import api from './client.js'

export async function listUsers(role) {
  const params = role ? { role } : undefined
  const { data } = await api.get('/users', { params })
  return data
}
