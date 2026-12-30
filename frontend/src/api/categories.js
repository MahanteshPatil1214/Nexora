import api from './client.js'

export async function listCategories(departmentId) {
  const params = departmentId ? { departmentId } : undefined
  const { data } = await api.get('/categories', { params })
  return data
}
