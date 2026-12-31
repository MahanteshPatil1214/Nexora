import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  FormControl,
  InputAdornment,
  InputLabel,
  Link as MuiLink,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import SearchIcon from '@mui/icons-material/Search'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { listRequests } from '../api/requests.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'REOPENED', label: 'Reopened' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

const PAGE_SIZE = 10

function pageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index)
  }
  const items = [0]
  const start = Math.max(1, currentPage - 1)
  const end = Math.min(totalPages - 2, currentPage + 1)
  if (start > 1) items.push('start-ellipsis')
  for (let index = start; index <= end; index += 1) items.push(index)
  if (end < totalPages - 2) items.push('end-ellipsis')
  items.push(totalPages - 1)
  return items
}

export default function RequestsPage({ mode }) {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || ''
  const priority = searchParams.get('priority') || ''
  const q = searchParams.get('q') || ''
  const rawPage = Number.parseInt(searchParams.get('page') || '0', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 0

  const [searchInput, setSearchInput] = useState(q)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Keep the text box in sync when the query string changes (back button,
  // Clear filters, navigation from the sidebar).
  useEffect(() => {
    setSearchInput(q)
  }, [q])

  // Debounce typing so we do not fire a request per keystroke.
  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === q) return undefined
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput, q, setSearchParams])

  function updateFilter(name, value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(name, value)
        else next.delete(name)
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  function goToPage(nextPage) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (nextPage > 0) next.set('page', String(nextPage))
      else next.delete('page')
      return next
    })
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const params = { page, size: PAGE_SIZE }
    if (status) params.status = status
    if (priority) params.priority = priority
    if (q) params.q = q
    listRequests(params)
      .then((data) => {
        if (cancelled) return
        if (data.totalPages > 0 && page >= data.totalPages) {
          // The current page disappeared (for example after data changed);
          // jump back to the last page that still exists.
          goToPage(data.totalPages - 1)
          return
        }
        setResult(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load requests.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, status, priority, q, page])

  const isRequester = user?.role === 'REQUESTER'
  const isAdmin = user?.role === 'ADMIN'
  const title = mode === 'tasks' ? 'My Tasks' : isAdmin ? 'All Requests' : 'My Requests'
  const subtitle =
    mode === 'tasks'
      ? 'Requests assigned to you.'
      : isRequester
        ? 'Track the requests you have submitted.'
        : 'Every request across the organisation.'
  const requests = result?.content || []
  const hasFilters = Boolean(status || priority || q)
  const from = (result?.page ?? 0) * (result?.size ?? PAGE_SIZE) + 1
  const to = Math.min(
    ((result?.page ?? 0) + 1) * (result?.size ?? PAGE_SIZE),
    result?.totalElements ?? requests.length,
  )

  return (
    <Box>
      <PageHeader
        eyebrow={mode === 'tasks' ? 'Technician desk' : isAdmin ? 'College office' : 'Student desk'}
        title={title}
        description={subtitle}
        actions={
          isRequester ? (
            <Button component={Link} to="/requests/new" variant="contained" startIcon={<AddIcon />}>
              New Request
            </Button>
          ) : undefined
        }
      />

      <Paper
        variant="outlined"
        sx={{
          mb: 2.5,
          p: 2,
          display: 'grid',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(0, 1fr) 180px 180px auto',
          },
          alignItems: 'center',
        }}
      >
        <TextField
          id="request-search"
          type="search"
          size="small"
          label="Search"
          placeholder="Title or request number"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />

        <FormControl size="small">
          <InputLabel id="filter-status-label">Status</InputLabel>
          <Select
            labelId="filter-status-label"
            id="filter-status"
            label="Status"
            value={status}
            onChange={(event) => updateFilter('status', event.target.value)}
          >
            <MenuItem value="">
              <em>All statuses</em>
            </MenuItem>
            {STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small">
          <InputLabel id="filter-priority-label">Priority</InputLabel>
          <Select
            labelId="filter-priority-label"
            id="filter-priority"
            label="Priority"
            value={priority}
            onChange={(event) => updateFilter('priority', event.target.value)}
          >
            <MenuItem value="">
              <em>All priorities</em>
            </MenuItem>
            {PRIORITY_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button
          type="button"
          variant="outlined"
          color="inherit"
          onClick={clearFilters}
          disabled={!hasFilters && !searchInput}
          sx={{ borderColor: 'divider', height: 40 }}
        >
          Clear
        </Button>
      </Paper>

      <ErrorAlert message={error} sx={{ mb: 2 }} />

      {loading ? (
        <LoadingState label="Loading requests..." />
      ) : requests.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No requests match your search' : 'No requests yet'}
          description={
            hasFilters
              ? 'Try a different search term or clear the filters.'
              : isRequester
                ? 'Submit your first request and it will appear here.'
                : 'Requests will appear here once they are created.'
          }
        >
          {hasFilters ? (
            <Button variant="outlined" color="inherit" onClick={clearFilters} sx={{ borderColor: 'divider' }}>
              Clear filters
            </Button>
          ) : (
            isRequester && (
              <Button component={Link} to="/requests/new" variant="contained">
                Create a request
              </Button>
            )
          )}
        </EmptyState>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell>Request</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Assigned to</TableCell>
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id} hover>
                  <TableCell>
                    <MuiLink
                      component={Link}
                      to={`/requests/${request.id}`}
                      underline="hover"
                      sx={{
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: '0.76rem',
                        color: 'primary.main',
                      }}
                    >
                      {request.requestNo}
                    </MuiLink>
                    <Typography variant="body2" sx={{ fontWeight: 600, maxWidth: 320 }} noWrap>
                      {request.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {request.location}
                    </Typography>
                  </TableCell>
                  <TableCell>{request.categoryName}</TableCell>
                  <TableCell>
                    <PriorityBadge priority={request.priority} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={request.status} />
                  </TableCell>
                  <TableCell>
                    {request.assignedToName || (
                      <Box component="span" sx={{ color: 'text.disabled' }}>
                        Unassigned
                      </Box>
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                    {formatDateTime(request.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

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
            <Typography variant="caption" color="text.secondary">
              Showing{' '}
              <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {from}–{to}
              </Box>{' '}
              of{' '}
              <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {result?.totalElements ?? requests.length}
              </Box>{' '}
              requests
            </Typography>

            {(result?.totalPages ?? 0) > 1 && (
              <Box
                component="nav"
                aria-label="Pagination"
                sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}
              >
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  onClick={() => goToPage(page - 1)}
                  disabled={result.first}
                  sx={{ borderColor: 'divider' }}
                >
                  Previous
                </Button>
                {pageItems(page, result.totalPages).map((item) =>
                  typeof item === 'number' ? (
                    <Button
                      key={item}
                      size="small"
                      variant={item === page ? 'contained' : 'outlined'}
                      color={item === page ? 'primary' : 'inherit'}
                      onClick={() => goToPage(item)}
                      aria-current={item === page ? 'page' : undefined}
                      sx={{
                        minWidth: 32,
                        px: 1,
                        ...(item !== page && { borderColor: 'divider' }),
                      }}
                    >
                      {item + 1}
                    </Button>
                  ) : (
                    <Box
                      key={item}
                      component="span"
                      aria-hidden="true"
                      sx={{ px: 0.5, color: 'text.disabled', fontSize: '0.75rem' }}
                    >
                      …
                    </Box>
                  ),
                )}
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  onClick={() => goToPage(page + 1)}
                  disabled={result.last}
                  sx={{ borderColor: 'divider' }}
                >
                  Next
                </Button>
              </Box>
            )}
          </Box>
        </TableContainer>
      )}
    </Box>
  )
}
