import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Typography,
} from '@mui/material'
import { getApiError } from '../api/errors.js'
import { assignRequest, updatePriority } from '../api/requests.js'
import { listUsers } from '../api/users.js'
import { useAuth } from '../context/AuthContext.jsx'

const ASSIGNABLE_STATUSES = ['OPEN', 'REOPENED', 'ASSIGNED', 'IN_PROGRESS']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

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
    selectedTechnician &&
    request.assignedTo?.id === selectedTechnician.id &&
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
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="overline" color="text.secondary">
        Admin Controls
      </Typography>

      {message && (
        <Alert severity="success" sx={{ mt: 1.5 }}>
          {message}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ mt: 2 }}>
        <FormControl fullWidth size="small" disabled={!canAssign}>
          <InputLabel id="assign-technician-label">Assign technician</InputLabel>
          <Select
            labelId="assign-technician-label"
            label="Assign technician"
            value={technicianId}
            onChange={(event) => setTechnicianId(event.target.value)}
          >
            <MenuItem value="">
              <em>Select a technician</em>
            </MenuItem>
            {technicians.map((technician) => (
              <MenuItem key={technician.id} value={String(technician.id)}>
                {technician.name}
                {technician.departmentName ? ` · ${technician.departmentName}` : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {!canAssign && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            This request can no longer be assigned in its current status.
          </Typography>
        )}
        <Button
          fullWidth
          variant="contained"
          onClick={handleAssign}
          disabled={!canAssign || assigning || !technicianId || assignmentUnchanged}
          sx={{ mt: 1.5 }}
        >
          {assigning ? 'Assigning...' : request.assignedTo ? 'Reassign Request' : 'Assign Request'}
        </Button>
      </Box>

      <Divider sx={{ my: 2.5 }} />

      <Box>
        <FormControl fullWidth size="small">
          <InputLabel id="request-priority-label">Priority</InputLabel>
          <Select
            labelId="request-priority-label"
            label="Priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
          >
            {PRIORITIES.map((value) => (
              <MenuItem key={value} value={value}>
                {value.charAt(0) + value.slice(1).toLowerCase()}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          onClick={handlePriority}
          disabled={savingPriority || priority === request.priority}
          sx={{ mt: 1.5, borderColor: 'divider' }}
        >
          {savingPriority ? 'Saving...' : 'Update Priority'}
        </Button>
      </Box>
    </Paper>
  )
}
