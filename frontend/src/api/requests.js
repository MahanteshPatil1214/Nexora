import api from './client.js'

export async function listRequests(params = {}) {
  const { data } = await api.get('/requests', { params })
  return data
}

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload)
  return data
}

export async function uploadAttachment(requestId, file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post(`/requests/${requestId}/attachments`, formData)
  return data
}
