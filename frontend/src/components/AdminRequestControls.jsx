import { useEffect, useState } from 'react'
import { getApiError } from '../api/errors.js'
import { assignRequest, updatePriority } from '../api/requests.js'
import { listUsers } from '../api/users.js'
import { useAuth } from '../context/AuthContext.jsx'

const ASSIGNABLE_STATUSES = ['OPEN', 'REOPENED', 'ASSIGNED', 'IN_PROGRESS']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const selectClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100 disabled:text-slate-500'

export default function AdminRequestControls({ request, onUpdated }) {
  const { user } = useAuth()
  const [technicians, setTechnicians] = useState([])
  const [technicianId, setTechnicianId] = useState(request.assignedTo?.id ? String(request.assignedTo.id) : '')
  const [priority, setPriority] = useState(request.priority)
  const [assigning, setAssigning] = useState(false)
  const [savingPriority, setSavingPriority] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    if (!isAdmin) return undefined
    let cancelled = false
    listUsers('TECHNICIAN')
      .then((data) => {
        if (!cancelled) setTechnicians(data.filter((technician) => technician.active))
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load technicians.'))
      })
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  useEffect(() => {
    setTechnicianId(request.assignedTo?.id ? String(request.assignedTo.id) : '')
    setPriority(request.priority)
  }, [request.id, request.assignedTo?.id, request.priority])

  if (!isAdmin) return null

  const canAssign = ASSIGNABLE_STATUSES.includes(request.status)
  const selectedTechnician = technicians.find((technician) => String(technician.id) === technicianId)
  const assignmentUnchanged =
    selectedTechnician && request.assignedTo?.id === selectedTechnician.id &&
    ['ASSIGNED', 'IN_PROGRESS'].includes(request.status)

  async function handleAssign() {
    setError('')
    setMessage('')
    if (!technicianId) {
      setError('Please select a technician.')
      return
    }
    setAssigning(true)
    try {
      const updated = await assignRequest(request.id, Number(technicianId))
      onUpdated(updated, { label: request.assignedTo ? 'Request reassigned' : 'Technician assigned' })
      setMessage(`Assigned to ${updated.assignedTo?.name}.`)
    } catch (err) {
      setError(getApiError(err, 'Unable to assign the request.'))
    } finally {
      setAssigning(false)
    }
  }

  async function handlePriority() {
    setError('')
    setMessage('')
    setSavingPriority(true)
    try {
      const updated = await updatePriority(request.id, priority)
      onUpdated(updated, { label: 'Priority updated' })
      setMessage('Priority updated.')
    } catch (err) {
      setError(getApiError(err, 'Unable to update the priority.'))
    } finally {
      setSavingPriority(false)
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Admin Controls</h2>

      {message && <p className="mt-3 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-3">
        <label htmlFor="assign-technician" className="block text-sm font-medium text-slate-700">
          Assign technician
        </label>
        <select
          id="assign-technician"
          value={technicianId}
          onChange={(event) => setTechnicianId(event.target.value)}
          disabled={!canAssign}
          className={selectClass}
        >
          <option value="">Select a technician</option>
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.name}
              {technician.departmentName ? ` (${technician.departmentName})` : ''}
            </option>
          ))}
        </select>
        {!canAssign && (
          <p className="mt-1 text-xs text-slate-500">
            This request can no longer be assigned in its current status.
          </p>
        )}
        <button
          type="button"
          onClick={handleAssign}
          disabled={!canAssign || assigning || !technicianId || assignmentUnchanged}
          className="mt-2 w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {assigning ? 'Assigning...' : request.assignedTo ? 'Reassign Request' : 'Assign Request'}
        </button>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <label htmlFor="request-priority" className="block text-sm font-medium text-slate-700">
          Priority
        </label>
        <select
          id="request-priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className={selectClass}
        >
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {value.charAt(0) + value.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handlePriority}
          disabled={savingPriority || priority === request.priority}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {savingPriority ? 'Saving...' : 'Update Priority'}
        </button>
      </div>
    </section>
  )
}
