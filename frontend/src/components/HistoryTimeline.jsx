import { useEffect, useState } from 'react'
import { Alert, Box, Paper, Typography } from '@mui/material'
import { getApiError } from '../api/errors.js'
import { getHistory } from '../api/requests.js'
import { formatDateTime } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'
import StatusBadge from './StatusBadge.jsx'

export default function HistoryTimeline({ requestId, refreshKey }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getHistory(requestId)
      .then((data) => {
        if (!cancelled) {
          // Show the newest event first.
          setEntries([...data].reverse())
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load history.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [requestId, refreshKey])

  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="overline" color="text.secondary">
        History
      </Typography>

      {loading ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Loading history...
        </Typography>
      ) : error ? (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      ) : entries.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          No history recorded yet.
        </Typography>
      ) : (
        <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2 }}>
          {entries.map((entry, index) => (
            <Box
              component="li"
              key={entry.id}
              sx={{ position: 'relative', display: 'flex', gap: 1.5, pb: index < entries.length - 1 ? 2.25 : 0 }}
            >
              {index < entries.length - 1 && (
                <Box
                  aria-hidden="true"
                  sx={{
                    position: 'absolute',
                    left: 4,
                    top: 14,
                    bottom: -2,
                    width: '1px',
                    bgcolor: 'divider',
                  }}
                />
              )}
              <Box
                sx={{
                  position: 'relative',
                  mt: 0.75,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  boxShadow: '0 0 0 3px rgba(31,92,74,0.12)',
                  flexShrink: 0,
                }}
              />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
                  {entry.oldStatus ? (
                    <>
                      <StatusBadge status={entry.oldStatus} />
                      <Typography variant="caption" color="text.secondary" aria-hidden="true">
                        →
                      </Typography>
                      <StatusBadge status={entry.newStatus} />
                    </>
                  ) : (
                    <StatusBadge status={entry.newStatus} />
                  )}
                </Box>
                {entry.note && (
                  <Typography
                    variant="body2"
                    sx={{ mt: 0.75, whiteSpace: 'pre-wrap', color: 'text.primary' }}
                  >
                    {entry.note}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {entry.changedByName} · {roleLabel(entry.changedByRole)} · {formatDateTime(entry.changedAt)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Paper>
  )
}
