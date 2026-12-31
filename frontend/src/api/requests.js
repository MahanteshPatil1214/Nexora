import api from './client.js'

export async function listRequests(params = {}) {
  const { data } = await api.get('/requests', { params })
  return data
}

export async function getRequest(id) {
  const { data } = await api.get(`/requests/${id}`)
  return data
}

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload)
  return data
}

export async function findDuplicateRequests(categoryId, location) {
  const { data } = await api.get('/requests/duplicates', {
    params: { categoryId, location },
  })
  return data
}

export async function uploadAttachment(requestId, file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post(`/requests/${requestId}/attachments`, formData)
  return data
}

export async function listAttachments(requestId) {
  const { data } = await api.get(`/requests/${requestId}/attachments`)
  return data
}

export async function downloadAttachment(id) {
  const { data } = await api.get(`/attachments/${id}`, { responseType: 'blob' })
  return data
}

export async function updateStatus(id, status, note) {
  const { data } = await api.patch(`/requests/${id}/status`, { status, note: note || null })
  return data
}

export async function assignRequest(id, technicianId) {
  const { data } = await api.patch(`/requests/${id}/assign`, { technicianId })
  return data
}

export async function updatePriority(id, priority) {
  const { data } = await api.patch(`/requests/${id}/priority`, { priority })
  return data
}

export async function getHistory(requestId) {
  const { data } = await api.get(`/requests/${requestId}/history`)
  return data
}

export async function listComments(requestId) {
  const { data } = await api.get(`/requests/${requestId}/comments`)
  return data
}

export async function addComment(requestId, message) {
  const { data } = await api.post(`/requests/${requestId}/comments`, { message })
  return data
}
