import { useEffect, useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import RadioButtonUncheckedOutlinedIcon from '@mui/icons-material/RadioButtonUncheckedOutlined'
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import AddIcon from '@mui/icons-material/Add'
import { Link } from 'react-router-dom'
import { getDashboard } from '../api/dashboard.js'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import RecentRequests from '../components/RecentRequests.jsx'
import { LoadingState } from '../components/StateViews.jsx'
import SummaryCard from '../components/SummaryCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const SUMMARY_CARDS = [
  { key: 'total', label: 'My requests', icon: <AssignmentOutlinedIcon />, tone: 'primary' },
  { key: 'OPEN', label: 'Open', icon: <RadioButtonUncheckedOutlinedIcon />, tone: 'info' },
  { key: 'IN_PROGRESS', label: 'In progress', icon: <AutorenewOutlinedIcon />, tone: 'warning' },
  { key: 'RESOLVED', label: 'Resolved', icon: <TaskAltOutlinedIcon />, tone: 'success' },
  { key: 'CLOSED', label: 'Closed', icon: <ArchiveOutlinedIcon />, tone: 'neutral' },
]

export default function RequesterDashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getDashboard()
      .then((data) => {
        if (!cancelled) setDashboard(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load your dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function valueFor(key) {
    if (!dashboard) return 0
    if (key === 'total') return dashboard.total
    return dashboard.byStatus?.[key] ?? 0
  }

  const awaitingConfirmation = dashboard?.byStatus?.RESOLVED ?? 0

  return (
    <Box>
      <PageHeader
        eyebrow="Student desk"
        title="Your Requests"
        description={`Welcome back, ${user?.name || 'student'}. Report new campus issues and confirm when they are fixed.`}
        actions={
          <>
            <Button component={Link} to="/requests" variant="outlined" color="inherit" sx={{ borderColor: 'divider' }}>
              My requests
            </Button>
            <Button component={Link} to="/requests/new" variant="contained" startIcon={<AddIcon />}>
              New Request
            </Button>
          </>
        }
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      {loading ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
            }}
          >
            {SUMMARY_CARDS.map((card) => (
              <SummaryCard
                key={card.key}
                label={card.label}
                value={valueFor(card.key)}
                icon={card.icon}
                tone={card.tone}
              />
            ))}
          </Box>

          {awaitingConfirmation > 0 && (
            <Alert
              severity="success"
              sx={{ mt: 2.5 }}
              action={
                <Button component={Link} to="/requests?status=RESOLVED" color="inherit" size="small">
                  Review
                </Button>
              }
            >
              You have <strong>{awaitingConfirmation}</strong> resolved request
              {awaitingConfirmation === 1 ? '' : 's'} waiting for your confirmation.
            </Alert>
          )}

          <Box sx={{ mt: 3 }}>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 1,
                mb: 1.5,
              }}
            >
              <Box>
                <Typography variant="h2" sx={{ fontSize: '1.05rem' }}>
                  Recent requests
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your latest submissions.
                </Typography>
              </Box>
              <Button component={Link} to="/requests" size="small" color="primary">
                View all
              </Button>
            </Box>
            <RecentRequests
              requests={dashboard?.recentRequests}
              emptyTitle="No requests yet"
              emptyDescription="Submit your first campus request and it will appear here."
            />
          </Box>
        </>
      )}
    </Box>
  )
}
