import { useEffect, useState } from 'react'
import {
  Box,
  ButtonBase,
  Chip,
  Paper,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import { Link } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { listRequests } from '../api/requests.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatDateTime } from '../utils/format.js'

const ACTIVE_STATUSES = ['ASSIGNED', 'IN_PROGRESS', 'REOPENED']

const METRICS = [
  { key: 'active', label: 'Active', accent: '#1F5C4A', bg: '#E6F0EC' },
  { key: 'inProgress', label: 'In Progress', accent: '#8A5512', bg: '#FAF0DD' },
  { key: 'done', label: 'Completed', accent: '#58625C', bg: '#EFECE5' },
]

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
  const counts = {
    active: active.length,
    inProgress: requests.filter((request) => request.status === 'IN_PROGRESS').length,
    done: done.length,
  }

  return (
    <Box>
      <PageHeader
        eyebrow="Technician desk"
        title="My Tasks"
        description="Requests assigned to you. Open a task to update its progress."
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      <Box
        sx={{
          mb: 2.5,
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
        }}
      >
        {METRICS.map((metric) => (
          <Paper key={metric.key} variant="outlined" sx={{ p: 2.25 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Box sx={{ width: 4, height: 28, borderRadius: 1, bgcolor: metric.accent }} />
              <Box>
                <Typography variant="overline" color="text.secondary">
                  {metric.label}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '1.55rem',
                    fontWeight: 600,
                    lineHeight: 1.1,
                    letterSpacing: '-0.02em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {counts[metric.key]}
                </Typography>
              </Box>
            </Box>
          </Paper>
        ))}
      </Box>

      <Tabs
        value={tab}
        onChange={(_event, value) => setTab(value)}
        sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Tab value="active" label={`Active (${active.length})`} />
        <Tab value="done" label={`Completed (${done.length})`} />
      </Tabs>

      {loading ? (
        <LoadingState label="Loading tasks..." />
      ) : visible.length === 0 ? (
        <EmptyState
          title={tab === 'active' ? 'No active tasks' : 'No completed tasks'}
          description={
            tab === 'active'
              ? 'New assignments will appear here.'
              : 'Tasks you resolve or that are closed will appear here.'
          }
        />
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          {visible.map((request) => (
            <Paper key={request.id} variant="outlined" sx={{ overflow: 'hidden' }}>
              <ButtonBase
                component={Link}
                to={`/requests/${request.id}`}
                sx={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  p: 2.5,
                  transition: 'background-color 140ms ease',
                  '&:hover': { bgcolor: '#FAF8F3' },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontWeight: 500,
                        color: 'primary.main',
                        display: 'block',
                      }}
                    >
                      {request.requestNo}
                    </Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 0.25 }} noWrap>
                      {request.title}
                    </Typography>
                  </Box>
                  <StatusBadge status={request.status} />
                </Box>

                <Box sx={{ mt: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
                  <PriorityBadge priority={request.priority} />
                  <Chip
                    size="small"
                    label={request.categoryName}
                    sx={{ bgcolor: '#EFECE5', color: '#4E5A54' }}
                  />
                </Box>

                <Box sx={{ mt: 1.75, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <PlaceOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    {request.location}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  Reported by {request.createdByName} · {formatDateTime(request.createdAt)}
                </Typography>
              </ButtonBase>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  )
}
