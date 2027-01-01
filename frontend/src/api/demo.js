import api from './client.js'

export async function getDemoInfo() {
  const { data } = await api.get('/demo/accounts')
  return data
}

export async function demoLoginRequest(role) {
  const { data } = await api.post('/demo/login', { role })
  return data
}
