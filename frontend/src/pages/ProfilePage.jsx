import { useState } from 'react'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'

function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

const ROLE_HINTS = {
  REQUESTER: 'As a student you can submit new campus requests, follow their progress and confirm when a fix works.',
  TECHNICIAN: 'As a technician you can work on requests assigned to you and update their status.',
  ADMIN: 'As a college admin you can assign technicians, manage users and reference data, and view institute reports.',
}

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth()
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  async function handleRefresh() {
    setError('')
    setFlash('')
    setRefreshing(true)
    try {
      await refreshProfile()
      setFlash('Profile refreshed.')
    } catch (err) {
      setError(getApiError(err, 'Unable to refresh your profile.'))
    } finally {
      setRefreshing(false)
    }
  }

  if (!user) return null

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-600">Your Nexora account details.</p>
      </div>

      <ErrorAlert message={error} className="mb-4" />
      {flash && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
        >
          {flash}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-700">
            {initials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="truncate text-sm text-slate-600">{user.email}</p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            {roleLabel(user.role)}
          </span>
        </div>

        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {ROLE_HINTS[user.role]}
        </p>

        <dl className="mt-6 divide-y divide-slate-100 text-sm">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Full name</dt>
            <dd className="font-medium text-slate-900">{user.name}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Email</dt>
            <dd className="break-all text-right font-medium text-slate-900">{user.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium text-slate-900">{roleLabel(user.role)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Department</dt>
            <dd className="font-medium text-slate-900">
              {user.departmentName || <span className="text-slate-400">Not assigned</span>}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Account status</dt>
            <dd>
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                  user.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {user.active ? 'Active' : 'Inactive'}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500">Member since</dt>
            <dd className="font-medium text-slate-900">{formatDate(user.createdAt)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? 'Refreshing...' : 'Refresh profile'}
          </button>
        </div>
      </section>
    </div>
  )
}
