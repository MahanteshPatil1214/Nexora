import api from './client.js'

export async function listAuditLogs({ page = 0, size = 25, action = '', actor = '' } = {}) {
  const params = { page, size }
  if (action) params.action = action
  if (actor) params.actor = actor
  const { data } = await api.get('/audit-logs', { params })
  return data
}
