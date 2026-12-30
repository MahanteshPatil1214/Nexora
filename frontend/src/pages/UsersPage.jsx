import { useEffect, useMemo, useState } from 'react'
import { getApiError } from '../api/errors.js'
import { changeUserRole, listUsers } from '../api/users.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate, formatLabel } from '../utils/format.js'

const ROLES = ['REQUESTER', 'TECHNICIAN', 'ADMIN']
const ROLE_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'REQUESTER', label: 'Requesters' },
  { value: 'TECHNICIAN', label: 'Technicians' },
  { value: 'ADMIN', label: 'Admins' },
]

export default function UsersPage() {
  const { user: currentUser, refreshProfile } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [roleTab, setRoleTab] = useState('ALL')
  const [updatingId, setUpdatingId] = useState(null)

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
    return () => {
      cancelled = true
    }
  }, [])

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
      setFlash(`${updated.name} is now ${formatLabel(updated.role)}.`)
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
        <p className="mt-1 text-sm text-slate-600">
          View all accounts and change roles. New sign-ups always start as Requesters.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {flash && (
        <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {flash}
        </div>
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
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading users...
        </div>
      ) : visibleUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No users in this role.
        </div>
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
                              {formatLabel(role)}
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
