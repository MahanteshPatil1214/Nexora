import api from './client.js'

export async function listDepartments() {
  const { data } = await api.get('/departments')
  return data
}

export async function createDepartment(name) {
  const { data } = await api.post('/departments', { name })
  return data
}

export async function updateDepartment(id, name) {
  const { data } = await api.put(`/departments/${id}`, { name })
  return data
}
