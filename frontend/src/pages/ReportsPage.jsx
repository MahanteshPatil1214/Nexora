import { useEffect, useState } from 'react'
import {
  Box,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { getApiError } from '../api/errors.js'
import { getRecurringReport, getWorkloadReport } from '../api/reports.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { LoadingState } from '../components/StateViews.jsx'

function SectionHeader({ title, description, action }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 2,
        px: { xs: 2, sm: 2.5 },
        py: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {description}
        </Typography>
      </Box>
      {action}
    </Box>
  )
}

function InlineNote({ children }) {
  return (
    <Typography
      variant="body2"
      color="text.secondary"
      sx={{ px: 2.5, py: 4, textAlign: 'center' }}
    >
      {children}
    </Typography>
  )
}

export default function ReportsPage() {
  const [workload, setWorkload] = useState([])
  const [recurring, setRecurring] = useState([])
  const [minCount, setMinCount] = useState(2)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([getWorkloadReport(), getRecurringReport(minCount)])
      .then(([workloadData, recurringData]) => {
        if (cancelled) return
        setWorkload(workloadData)
        setRecurring(recurringData)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load reports.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [minCount])

  return (
    <Box>
      <PageHeader
        eyebrow="College office"
        title="Reports"
        description="Technician workload and repeating issues surfaced from all requests."
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      <Paper component="section" variant="outlined">
        <SectionHeader
          title="Technician Workload"
          description="Active work includes assigned, in progress and reopened requests."
        />

        {loading ? (
          <Box sx={{ p: 2 }}>
            <LoadingState label="Loading workload..." />
          </Box>
        ) : workload.length === 0 ? (
          <InlineNote>No technician accounts have been created yet.</InlineNote>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Technician</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell align="right">Active</TableCell>
                  <TableCell align="right">Assigned</TableCell>
                  <TableCell align="right">In Progress</TableCell>
                  <TableCell align="right">Resolved</TableCell>
                  <TableCell align="right">Closed</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {workload.map((technician) => (
                  <TableRow key={technician.technicianId} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {technician.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {technician.email}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {technician.departmentName || (
                        <Box component="span" sx={{ color: 'text.disabled' }}>
                          —
                        </Box>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: 'primary.main' }}>
                      {technician.active}
                    </TableCell>
                    <TableCell align="right">{technician.assigned}</TableCell>
                    <TableCell align="right">{technician.inProgress}</TableCell>
                    <TableCell align="right">{technician.resolved}</TableCell>
                    <TableCell align="right">{technician.closed}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      {technician.totalAssigned}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Paper component="section" variant="outlined" sx={{ mt: 3 }}>
        <SectionHeader
          title="Recurring Issues"
          description="Same category and location reported repeatedly."
          action={
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel id="recurring-min-count-label">Minimum reports</InputLabel>
              <Select
                labelId="recurring-min-count-label"
                id="recurring-min-count"
                label="Minimum reports"
                value={minCount}
                onChange={(event) => setMinCount(Number(event.target.value))}
              >
                {[2, 3, 5, 10].map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}+
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          }
        />

        {loading ? (
          <Box sx={{ p: 2 }}>
            <LoadingState label="Loading recurring issues..." />
          </Box>
        ) : recurring.length === 0 ? (
          <InlineNote>
            No category and location combination has been reported {minCount}+ times.
          </InlineNote>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 560 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Category</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell align="right">Requests</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recurring.map((issue) => (
                  <TableRow key={`${issue.categoryId}-${issue.location}`} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{issue.categoryName}</TableCell>
                    <TableCell>{issue.departmentName}</TableCell>
                    <TableCell>{issue.location}</TableCell>
                    <TableCell align="right">
                      <Chip
                        size="small"
                        label={issue.count}
                        sx={{
                          bgcolor: '#FAF0DD',
                          color: '#7D4E11',
                          border: '1px solid #EAD2A4',
                        }}
                        variant="outlined"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  )
}
