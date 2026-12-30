import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { listRequests } from '../api/requests.js'
import PriorityBadge from '../components/PriorityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatDateTime } from '../utils/format.js'

const ACTIVE_STATUSES = ['ASSIGNED', 'IN_PROGRESS', 'REOPENED']

export default function TechnicianTasksPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('active')

  useEffect(() => {
    let cancelled = false
    listRequests({ page: 0, size: 100 })
      .then((data) => {
        if (!cancelled) setRequests(data.content || [])
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load your tasks.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const active = requests.filter((request) => ACTIVE_STATUSES.includes(request.status))
  const done = requests.filter((request) => !ACTIVE_STATUSES.includes(request.status))
  const visible = tab === 'active' ? active : done

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Tasks</h1>
        <p className="mt-1 text-sm text-slate-600">
          Requests assigned to you. Open a task to update its progress.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{active.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">In Progress</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {requests.filter((request) => request.status === 'IN_PROGRESS').length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Completed</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{done.length}</p>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
            tab === 'active' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
          }`}
        >
          Active ({active.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('done')}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
            tab === 'done' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
          }`}
        >
          Completed ({done.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading tasks...
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {tab === 'active' ? 'No active tasks' : 'No completed tasks'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'active'
              ? 'New assignments will appear here.'
              : 'Tasks you resolve or that are closed will appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((request) => (
            <Link
              key={request.id}
              to={`/requests/${request.id}`}
              className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-indigo-600">{request.requestNo}</p>
                  <h2 className="mt-1 font-semibold text-slate-900">{request.title}</h2>
                </div>
                <StatusBadge status={request.status} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <PriorityBadge priority={request.priority} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {request.categoryName}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">Location: {request.location}</p>
              <p className="mt-1 text-xs text-slate-500">
                Reported by {request.createdByName} · {formatDateTime(request.createdAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
