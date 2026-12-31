import { useEffect, useState } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import RadioButtonUncheckedOutlinedIcon from '@mui/icons-material/RadioButtonUncheckedOutlined'
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined'
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { getReportSummary } from '../api/reports.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { LoadingState } from '../components/StateViews.jsx'
import SummaryCard from '../components/SummaryCard.jsx'

const SUMMARY_CARDS = [
  { key: 'total', label: 'Total requests', icon: <AssignmentOutlinedIcon />, tone: 'primary' },
  { key: 'OPEN', label: 'Open', icon: <RadioButtonUncheckedOutlinedIcon />, tone: 'info' },
  { key: 'IN_PROGRESS', label: 'In progress', icon: <AutorenewOutlinedIcon />, tone: 'warning' },
  { key: 'RESOLVED', label: 'Resolved', icon: <TaskAltOutlinedIcon />, tone: 'success' },
  { key: 'CLOSED', label: 'Closed', icon: <ArchiveOutlinedIcon />, tone: 'neutral' },
]

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getReportSummary()
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load the dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function valueFor(key) {
    if (!summary) return 0
    if (key === 'total') return summary.total
    return summary.byStatus?.[key] ?? 0
  }

  return (
    <Box>
      <PageHeader
        eyebrow="College office"
        title="Admin Dashboard"
        description="Everything moving through the campus maintenance desk, in one snapshot."
        actions={
          <>
            <Button component={Link} to="/requests" variant="outlined" color="inherit" sx={{ borderColor: 'divider' }}>
              View all requests
            </Button>
            <Button component={Link} to="/reports" variant="contained">
              Reports
            </Button>
          </>
        }
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      {loading ? (
        <LoadingState label="Loading dashboard..." />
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

          {summary && (
            <Paper variant="outlined" sx={{ mt: 3, p: { xs: 2.25, sm: 3 } }}>
              <Typography variant="overline" color="text.secondary">
                Requests by category
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Which kinds of issues come up most often across the institute.
              </Typography>

              {summary.byCategory?.length ? (
                <Box sx={{ mt: 2, height: Math.max(260, summary.byCategory.length * 44 + 40) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.byCategory}
                      layout="vertical"
                      margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D6" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#6B756F' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="categoryName"
                        width={150}
                        tick={{ fontSize: 12, fill: '#2B3530' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(31,92,74,0.06)' }}
                        contentStyle={{
                          borderRadius: 8,
                          border: '1px solid #E2DCD0',
                          boxShadow: '0 8px 24px rgba(28,38,35,0.12)',
                          fontSize: 12,
                        }}
                        formatter={(value, _name, item) => [
                          `${value} request${value === 1 ? '' : 's'}`,
                          item?.payload?.departmentName
                            ? `${item.payload.categoryName} · ${item.payload.departmentName}`
                            : item?.payload?.categoryName || 'Requests',
                        ]}
                      />
                      <Bar dataKey="count" fill="#1F5C4A" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box
                  sx={{
                    mt: 2.5,
                    py: 4,
                    px: 2,
                    textAlign: 'center',
                    border: '1px dashed',
                    borderColor: 'divider',
                    borderRadius: 1.5,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No requests have been submitted yet, so there is nothing to chart.
                  </Typography>
                </Box>
              )}
            </Paper>
          )}
        </>
      )}
    </Box>
  )
}
