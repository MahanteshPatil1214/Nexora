import { useEffect, useMemo, useState } from 'react'
import { listDepartments } from '../api/departments.js'
import { getApiError } from '../api/errors.js'
import { changeUserRole, createUser, listUsers } from '../api/users.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'

const ROLES = ['REQUESTER', 'TECHNICIAN', 'ADMIN']
const ROLE_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'REQUESTER', label: 'Students' },
  { value: 'TECHNICIAN', label: 'Technicians' },
  { value: 'ADMIN', label: 'College Admins' },
]

export default function UsersPage() {
  const { user: currentUser, refreshProfile } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [roleTab, setRoleTab] = useState('ALL')
  const [updatingId, setUpdatingId] = useState(null)
  const [departments, setDepartments] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', departmentId: '' })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    listUsers()
      .then((data) => {
        if (!cancelled) setUsers(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load users.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    listDepartments()
      .then((data) => {
        if (!cancelled) setDepartments(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  function updateCreateField(field) {
    return (event) => setCreateForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleCreateTechnician(event) {
    event.preventDefault()
    setError('')
    setFlash('')
    if (createForm.name.trim().length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    if (createForm.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setCreating(true)
    try {
      const created = await createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: 'TECHNICIAN',
        departmentId: createForm.departmentId || null,
      })
      setUsers((current) => [...current, created])
      setFlash(`Technician login created for ${created.email}. They can sign in at /login/technician.`)
      setCreateForm({ name: '', email: '', password: '', departmentId: '' })
      setShowCreate(false)
      setRoleTab('TECHNICIAN')
    } catch (err) {
      const body = err.response?.data
      const fieldMessage = body?.fieldErrors ? Object.values(body.fieldErrors)[0] : null
      setError(fieldMessage || body?.message || 'Unable to create the technician account.')
    } finally {
      setCreating(false)
    }
  }

  const visibleUsers = useMemo(
    () => (roleTab === 'ALL' ? users : users.filter((user) => user.role === roleTab)),
    [users, roleTab],
  )

  async function handleRoleChange(targetUser, newRole) {
    if (targetUser.role === newRole) return
    setError('')
    setFlash('')
    setUpdatingId(targetUser.id)
    try {
      const updated = await changeUserRole(targetUser.id, newRole)
      setUsers((current) => current.map((user) => (user.id === updated.id ? updated : user)))
      setFlash(`${updated.name} is now ${roleLabel(updated.role)}.`)
      if (updated.id === currentUser?.id) {
        refreshProfile().catch(() => {})
      }
    } catch (err) {
      setError(getApiError(err, 'Unable to change the role.'))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create technician logins and manage account roles. Students register themselves.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate((open) => !open)
            setError('')
          }}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          {showCreate ? 'Close form' : '+ Create technician'}
        </button>
      </div>

      <ErrorAlert message={error} className="mb-4" />
      {flash && (
        <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {flash}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateTechnician}
          className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          noValidate
        >
          <div className="mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Create technician login
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              The technician signs in with this email and password at the Technician login page.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="tech-name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="tech-name"
                name="name"
                type="text"
                required
                value={createForm.name}
                onChange={updateCreateField('name')}
                placeholder="Ravi Tech"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label htmlFor="tech-email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="tech-email"
                name="email"
                type="email"
                required
                value={createForm.email}
                onChange={updateCreateField('email')}
                placeholder="tech@college.edu"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label htmlFor="tech-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="tech-password"
                name="password"
                type="text"
                required
                autoComplete="new-password"
                value={createForm.password}
                onChange={updateCreateField('password')}
                placeholder="At least 8 characters"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label htmlFor="tech-department" className="block text-sm font-medium text-slate-700">
                Department (optional)
              </label>
              <select
                id="tech-department"
                name="departmentId"
                value={createForm.departmentId}
                onChange={updateCreateField('departmentId')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              >
                <option value="">No department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create technician account'}
            </button>
            <p className="text-xs text-slate-500">
              Share the email and password with the technician after creating the account.
            </p>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {ROLE_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setRoleTab(tab.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
              roleTab === tab.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading users..." />
      ) : visibleUsers.length === 0 ? (
        <EmptyState title="No users in this role" description="Try another role tab." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((account) => {
                  const isSelf = account.id === currentUser?.id
                  const updating = updatingId === account.id
                  return (
                    <tr key={account.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {account.name}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{account.email}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {account.departmentName || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            account.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {account.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDate(account.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${account.name}`}
                          value={account.role}
                          disabled={isSelf || updating}
                          title={isSelf ? 'You cannot change your own role' : undefined}
                          onChange={(event) => handleRoleChange(account, event.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {roleLabel(role)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
            Showing {visibleUsers.length} of {users.length} users
          </div>
        </div>
      )}
    </div>
  )
}
