import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { getRequest } from '../api/requests.js'
import AdminRequestControls from '../components/AdminRequestControls.jsx'
import CommentsSection from '../components/CommentsSection.jsx'
import HistoryTimeline from '../components/HistoryTimeline.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import RequestActions from '../components/RequestActions.jsx'
import RequestAttachments from '../components/RequestAttachments.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-right text-sm text-slate-800">{children}</dd>
    </div>
  )
}

export default function RequestDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)
  const [flash, setFlash] = useState(() => {
    if (location.state?.uploadError) {
      return { type: 'warning', message: location.state.uploadError }
    }
    if (location.state?.created) {
      return { type: 'success', message: 'Request created successfully.' }
    }
    return null
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getRequest(id)
      setRequest(data)
    } catch (err) {
      setError(getApiError(err, 'Unable to load this request.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  function handleUpdated(updated, action) {
    setRequest(updated)
    setHistoryVersion((value) => value + 1)
    setFlash({ type: 'success', message: `Status updated: ${action.label}.` })
  }

  const backTo = user?.role === 'TECHNICIAN' ? '/tasks' : '/requests'

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading request...
      </div>
    )
  }

  if (error || !request) {
    return (
      <div>
        <Link to={backTo} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Back
        </Link>
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error || 'Request not found.'}
        </div>
      </div>
    )
  }

  const creator = request.createdBy
  const assignee = request.assignedTo

  return (
    <div>
      <Link to={backTo} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        ← {user?.role === 'ADMIN' ? 'Back to all requests' : user?.role === 'TECHNICIAN' ? 'Back to my tasks' : 'Back to my requests'}
      </Link>

      {flash && (
        <div
          role="status"
          className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
            flash.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {flash.message}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wide text-indigo-600">{request.requestNo}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{request.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} />
            <PriorityBadge priority={request.priority} />
            <span className="text-xs text-slate-500">Created {formatDateTime(request.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-800">
              {request.description}
            </p>
            {request.resolutionNotes && (
              <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Resolution Notes
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm text-emerald-900">
                  {request.resolutionNotes}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Photos</h2>
            <RequestAttachments requestId={request.id} />
          </section>

          <CommentsSection requestId={request.id} />
        </div>

        <aside className="space-y-6">
          <AdminRequestControls request={request} onUpdated={handleUpdated} />
          <RequestActions request={request} onUpdated={handleUpdated} />

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Details</h2>
            <dl className="mt-2">
              <DetailRow label="Category">{request.categoryName}</DetailRow>
              <DetailRow label="Location">{request.location}</DetailRow>
              <DetailRow label="Created by">
                <span className="font-medium">{creator?.name}</span>
                <span className="block text-xs text-slate-500">{creator?.email}</span>
              </DetailRow>
              <DetailRow label="Assigned to">
                {assignee ? (
                  <>
                    <span className="font-medium">{assignee.name}</span>
                    <span className="block text-xs text-slate-500">{assignee.email}</span>
                  </>
                ) : (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </DetailRow>
              <DetailRow label="Updated">{formatDateTime(request.updatedAt)}</DetailRow>
              {request.resolvedAt && <DetailRow label="Resolved">{formatDateTime(request.resolvedAt)}</DetailRow>}
              {request.closedAt && <DetailRow label="Closed">{formatDateTime(request.closedAt)}</DetailRow>}
            </dl>
          </section>

          <HistoryTimeline requestId={request.id} refreshKey={historyVersion} />
        </aside>
      </div>
    </div>
  )
}
