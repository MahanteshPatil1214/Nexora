import api from './client.js'

export async function listUsers(role) {
  const params = role ? { role } : undefined
  const { data } = await api.get('/users', { params })
  return data
}

export async function createUser({ name, email, password, role = 'TECHNICIAN', departmentId }) {
  const { data } = await api.post('/users', {
    name,
    email,
    password,
    role,
    departmentId: departmentId ? Number(departmentId) : null,
  })
  return data
}

export async function changeUserRole(id, role) {
  const { data } = await api.patch(`/users/${id}/role`, { role })
  return data
}

export async function resetTechnicianPassword(id, newPassword) {
  await api.post(`/users/${id}/reset-password`, { newPassword })
}
