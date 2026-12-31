import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import { listAuditLogs } from '../api/audit.js'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'
import { formatDateTime } from '../utils/format.js'

const PAGE_SIZE = 25

function actionColor(action) {
  if (!action) return 'default'
  if (action.includes('FAILED') || action.includes('BLOCKED') || action.includes('MISMATCH')) return 'error'
  if (action.includes('RESET') || action.includes('ROLE_CHANGED') || action.includes('LOGOUT_ALL')) return 'warning'
  if (action.includes('LOGIN_SUCCESS') || action.includes('CREATED') || action.includes('PASSWORD_CHANGED')) return 'success'
  return 'default'
}

export default function AuditLogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const action = searchParams.get('action') || ''
  const actor = searchParams.get('actor') || ''
  const rawPage = Number.parseInt(searchParams.get('page') || '0', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 0

  const [actionInput, setActionInput] = useState(action)
  const [actorInput, setActorInput] = useState(actor)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setActionInput(action)
    setActorInput(actor)
  }, [action, actor])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    listAuditLogs({ page, size: PAGE_SIZE, action, actor })
      .then((data) => {
        if (cancelled) return
        if (data.totalPages > 0 && page >= data.totalPages) {
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev)
              next.set('page', String(data.totalPages - 1))
              return next
            },
            { replace: true },
          )
          return
        }
        setResult(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load audit logs.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [action, actor, page, setSearchParams])

  function handleApply(event) {
    event.preventDefault()
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        const trimmedAction = actionInput.trim().toUpperCase()
        const trimmedActor = actorInput.trim()
        if (trimmedAction) next.set('action', trimmedAction)
        else next.delete('action')
        if (trimmedActor) next.set('actor', trimmedActor)
        else next.delete('actor')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setActionInput('')
    setActorInput('')
    setSearchParams({}, { replace: true })
  }

  function goToPage(nextPage) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (nextPage > 0) next.set('page', String(nextPage))
        else next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const entries = result?.content || []
  const totalPages = result?.totalPages ?? 0
  const hasFilters = Boolean(action || actor)

  return (
    <Box>
      <PageHeader
        eyebrow="Security"
        title="Audit log"
        description="Sign-ins, account changes, admin actions and request workflow changes, newest first."
      />

      <Paper component="form" onSubmit={handleApply} variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' },
            alignItems: 'center',
          }}
        >
          <TextField
            id="audit-action"
            label="Action"
            placeholder="e.g. LOGIN_FAILED"
            size="small"
            value={actionInput}
            onChange={(event) => setActionInput(event.target.value)}
          />
          <TextField
            id="audit-actor"
            label="Actor email"
            placeholder="Search by email"
            size="small"
            value={actorInput}
            onChange={(event) => setActorInput(event.target.value)}
          />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button type="submit" variant="contained" size="small" sx={{ px: 2.5 }}>
              Filter
            </Button>
            {hasFilters && (
              <Button type="button" variant="outlined" color="inherit" size="small" onClick={clearFilters}>
                Clear
              </Button>
            )}
          </Box>
        </Box>
      </Paper>

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      {loading ? (
        <LoadingState label="Loading audit log..." />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No audit entries found"
          description={hasFilters ? 'Try a different action or actor filter.' : 'Security and admin events will appear here as they happen.'}
        />
      ) : (
        <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
          <TableContainer>
            <Table size="small" aria-label="Audit log entries">
              <TableHead>
                <TableRow>
                  <TableCell>Time</TableCell>
                  <TableCell>Actor</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Entity</TableCell>
                  <TableCell>Summary</TableCell>
                  <TableCell>IP address</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(entry.createdAt)}</TableCell>
                    <TableCell sx={{ maxWidth: 200, wordBreak: 'break-word' }}>
                      {entry.actorEmail || '—'}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={entry.action} color={actionColor(entry.action)} variant="outlined" />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {entry.entityType ? `${entry.entityType}${entry.entityId ? ` #${entry.entityId}` : ''}` : '—'}
                    </TableCell>
                    <TableCell sx={{ minWidth: 220 }}>
                      <Typography variant="body2">{entry.summary || '—'}</Typography>
                      {entry.details && (
                        <Typography variant="caption" color="text.secondary">
                          {entry.details}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{entry.ipAddress || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderTop: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {result?.totalElements ?? 0} entries · page {page + 1} of {Math.max(totalPages, 1)}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                type="button"
                size="small"
                variant="outlined"
                color="inherit"
                disabled={page <= 0 || loading}
                onClick={() => goToPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="small"
                variant="outlined"
                color="inherit"
                disabled={page + 1 >= totalPages || loading}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </Button>
            </Box>
          </Box>
        </Paper>
      )}
    </Box>
  )
}
