import api from './client.js'

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload)
  return data
}
