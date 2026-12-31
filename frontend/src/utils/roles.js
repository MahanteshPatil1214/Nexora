import { formatLabel } from './format.js'

// Backend role names stay REQUESTER / TECHNICIAN / ADMIN. The UI presents them
// in the campus context: students raise requests, technicians resolve them and
// college admins run the institute workflow.
export const ROLE_LABELS = {
  REQUESTER: 'Student',
  TECHNICIAN: 'Technician',
  ADMIN: 'College Admin',
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || formatLabel(role)
}
