import { useEffect, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined'
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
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
  { key: 'active', label: 'Active work', icon: <BoltOutlinedIcon />, tone: 'clay' },
  { key: 'ASSIGNED', label: 'Assigned', icon: <AssignmentOutlinedIcon />, tone: 'primary' },
  { key: 'IN_PROGRESS', label: 'In progress', icon: <ScheduleOutlinedIcon />, tone: 'warning' },
  { key: 'RESOLVED', label: 'Resolved', icon: <TaskAltOutlinedIcon />, tone: 'success' },
  { key: 'CLOSED', label: 'Closed', icon: <ArchiveOutlinedIcon />, tone: 'neutral' },
]

export default function TechnicianDashboardPage() {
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
    if (key === 'active') {
      return (
        (dashboard.byStatus?.ASSIGNED ?? 0) +
        (dashboard.byStatus?.IN_PROGRESS ?? 0) +
        (dashboard.byStatus?.REOPENED ?? 0)
      )
    }
    return dashboard.byStatus?.[key] ?? 0
  }

  return (
    <Box>
      <PageHeader
        eyebrow="Technician desk"
        title="Field Queue"
        description={`Welcome back, ${user?.name || 'technician'}. Here is your assigned workload and latest updates.`}
        actions={
          <Button component={Link} to="/tasks" variant="contained">
            Open my tasks
          </Button>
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
                  Recent assignments
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Requests assigned to you. Open one to update its status.
                </Typography>
              </Box>
              <Button component={Link} to="/tasks" size="small">
                View all tasks
              </Button>
            </Box>
            <RecentRequests
              requests={dashboard?.recentRequests}
              emptyTitle="No assignments yet"
              emptyDescription="Requests assigned to you by the college admin will appear here."
            />
          </Box>
        </>
      )}
    </Box>
  )
}
