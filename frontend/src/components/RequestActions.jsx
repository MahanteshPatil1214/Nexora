import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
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
        tone: 'error',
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
        tone: 'success',
        modalTitle: 'Confirm the issue is fixed?',
        noteLabel: 'Comment (optional)',
        requiredNote: false,
      })
      actions.push({
        key: 'reopen',
        label: 'Reopen Request',
        status: 'REOPENED',
        tone: 'warning',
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
        tone: 'primary',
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
        tone: 'success',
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
      tone: 'error',
      modalTitle: 'Reject this request',
      noteLabel: 'Reason for rejection',
      requiredNote: true,
    })
  }

  return actions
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
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="overline" color="text.secondary">
        Actions
      </Typography>
      <Box sx={{ mt: 1.75, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {actions.map((action) => (
          <Button
            key={action.key}
            variant="contained"
            color={action.tone}
            onClick={() => openAction(action)}
          >
            {action.label}
          </Button>
        ))}
      </Box>

      <Dialog open={Boolean(activeAction)} onClose={closeModal} fullWidth maxWidth="xs">
        {activeAction && (
          <>
            <DialogTitle sx={{ pb: 1 }}>{activeAction.modalTitle}</DialogTitle>
            <DialogContent>
              <DialogContentText sx={{ fontSize: '0.85rem', mb: 2 }}>
                This action updates the request status immediately.
              </DialogContentText>
              <TextField
                id="status-action-note"
                label={activeAction.noteLabel}
                required={activeAction.requiredNote}
                multiline
                rows={4}
                fullWidth
                autoFocus
                slotProps={{ htmlInput: { maxLength: 2000 } }}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value)
                  setError('')
                }}
              />
              {error && (
                <Alert severity="error" sx={{ mt: 1.5 }}>
                  {error}
                </Alert>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={closeModal} disabled={submitting} color="inherit">
                Cancel
              </Button>
              <Button
                onClick={confirmAction}
                variant="contained"
                color={activeAction.tone}
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Confirm'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Paper>
  )
}
