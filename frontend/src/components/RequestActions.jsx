import { useState } from 'react'
import { getApiError } from '../api/errors.js'
import { updateStatus } from '../api/requests.js'
import { useAuth } from '../context/AuthContext.jsx'

function availableActions(request, user) {
  if (!request || !user) return []
  const actions = []
  const isOwner = request.createdBy?.id === user.id
  const isAssignee = request.assignedTo?.id === user.id

  if (user.role === 'REQUESTER' && isOwner) {
    if (request.status === 'OPEN') {
      actions.push({
        key: 'cancel',
        label: 'Cancel Request',
        status: 'CANCELLED',
        variant: 'danger',
        modalTitle: 'Cancel this request?',
        noteLabel: 'Reason (optional)',
        requiredNote: false,
      })
    }
    if (request.status === 'RESOLVED') {
      actions.push({
        key: 'close',
        label: 'Confirm Fix',
        status: 'CLOSED',
        variant: 'primary',
        modalTitle: 'Confirm the issue is fixed?',
        noteLabel: 'Comment (optional)',
        requiredNote: false,
      })
      actions.push({
        key: 'reopen',
        label: 'Reopen Request',
        status: 'REOPENED',
        variant: 'warning',
        modalTitle: 'Reopen this request',
        noteLabel: 'What is still not working?',
        requiredNote: true,
      })
    }
  }

  if (user.role === 'TECHNICIAN' && isAssignee) {
    if (request.status === 'ASSIGNED') {
      actions.push({
        key: 'start',
        label: 'Start Work',
        status: 'IN_PROGRESS',
        variant: 'primary',
        modalTitle: 'Start working on this request?',
        noteLabel: 'Note (optional)',
        requiredNote: false,
      })
    }
    if (request.status === 'IN_PROGRESS') {
      actions.push({
        key: 'resolve',
        label: 'Mark Resolved',
        status: 'RESOLVED',
        variant: 'success',
        modalTitle: 'Resolve this request',
        noteLabel: 'Resolution notes',
        requiredNote: true,
      })
    }
  }

  if (user.role === 'ADMIN' && request.status === 'OPEN') {
    actions.push({
      key: 'reject',
      label: 'Reject Request',
      status: 'REJECTED',
      variant: 'danger',
      modalTitle: 'Reject this request',
      noteLabel: 'Reason for rejection',
      requiredNote: true,
    })
  }

  return actions
}

const BUTTON_STYLES = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  warning: 'bg-amber-500 text-white hover:bg-amber-600',
  danger: 'bg-red-600 text-white hover:bg-red-700',
}

export default function RequestActions({ request, onUpdated }) {
  const { user } = useAuth()
  const [activeAction, setActiveAction] = useState(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const actions = availableActions(request, user)
  if (actions.length === 0) return null

  function openAction(action) {
    setActiveAction(action)
    setNote('')
    setError('')
  }

  function closeModal() {
    if (submitting) return
    setActiveAction(null)
    setNote('')
    setError('')
  }

  async function confirmAction() {
    if (!activeAction) return
    const trimmed = note.trim()
    if (activeAction.requiredNote && !trimmed) {
      setError(`${activeAction.noteLabel} is required.`)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const updated = await updateStatus(request.id, activeAction.status, trimmed)
      setActiveAction(null)
      setNote('')
      onUpdated(updated, activeAction)
    } catch (err) {
      setError(getApiError(err, 'Unable to update the status.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Actions</h2>
      <div className="mt-3 flex flex-col gap-2">
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={() => openAction(action)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold shadow-sm ${BUTTON_STYLES[action.variant]}`}
          >
            {action.label}
          </button>
        ))}
      </div>

      {activeAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeAction.modalTitle}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">{activeAction.modalTitle}</h3>
            <label htmlFor="status-action-note" className="mt-4 block text-sm font-medium text-slate-700">
              {activeAction.noteLabel}
              {activeAction.requiredNote && <span className="text-red-500"> *</span>}
            </label>
            <textarea
              id="status-action-note"
              rows={4}
              maxLength={2000}
              value={note}
              onChange={(event) => {
                setNote(event.target.value)
                setError('')
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              autoFocus
            />
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAction}
                disabled={submitting}
                className={`rounded-lg px-4 py-2 text-sm font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_STYLES[activeAction.variant]}`}
              >
                {submitting ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
