import api from './client.js'

export async function listCategories(departmentId) {
  const params = departmentId ? { departmentId } : undefined
  const { data } = await api.get('/categories', { params })
  return data
}

export async function createCategory(name, departmentId) {
  const { data } = await api.post('/categories', { name, departmentId })
  return data
}

export async function updateCategory(id, name, departmentId) {
  const { data } = await api.put(`/categories/${id}`, { name, departmentId })
  return data
}
