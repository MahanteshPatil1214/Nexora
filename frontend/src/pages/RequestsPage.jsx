import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { listRequests } from '../api/requests.js'
import PriorityBadge from '../components/PriorityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'

export default function RequestsPage({ mode }) {
  const { user } = useAuth()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    listRequests({ page: 0, size: 100 })
      .then((data) => {
        if (!cancelled) setResult(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load requests.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [mode])

  const isRequester = user?.role === 'REQUESTER'
  const isAdmin = user?.role === 'ADMIN'
  const title = mode === 'tasks' ? 'My Tasks' : isAdmin ? 'All Requests' : 'My Requests'
  const subtitle =
    mode === 'tasks'
      ? 'Requests assigned to you.'
      : isRequester
        ? 'Track the requests you have submitted.'
        : 'Every request across the organisation.'
  const requests = result?.content || []

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        {isRequester && (
          <Link
            to="/requests/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + New Request
          </Link>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No requests yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {isRequester
              ? 'Submit your first request and it will appear here.'
              : 'Requests will appear here once they are created.'}
          </p>
          {isRequester && (
            <Link
              to="/requests/new"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create a request
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned to</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <tr key={request.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/requests/${request.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {request.requestNo}
                      </Link>
                      <p className="mt-0.5 max-w-xs truncate font-medium text-slate-900">
                        {request.title}
                      </p>
                      <p className="text-xs text-slate-500">{request.location}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{request.categoryName}</td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={request.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {request.assignedToName || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateTime(request.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
            Showing {requests.length} of {result?.totalElements ?? requests.length} requests
          </div>
        </div>
      )}
    </div>
  )
}
