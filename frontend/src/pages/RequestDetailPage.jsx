import { useCallback, useEffect, useState } from 'react'
import { Alert, Box, Link as MuiLink, Paper, Typography } from '@mui/material'
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { getRequest } from '../api/requests.js'
import AdminRequestControls from '../components/AdminRequestControls.jsx'
import CommentsSection from '../components/CommentsSection.jsx'
import ErrorAlert from '../components/ErrorAlert.jsx'
import HistoryTimeline from '../components/HistoryTimeline.jsx'
import { LoadingState } from '../components/StateViews.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import RequestActions from '../components/RequestActions.jsx'
import RequestAttachments from '../components/RequestAttachments.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'

function DetailRow({ label, children }) {
  return (
    <Box
      component="div"
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 2.5,
        py: 1.2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Typography
        variant="caption"
        component="dt"
        sx={{ fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', flexShrink: 0 }}
        color="text.secondary"
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        component="dd"
        sx={{ m: 0, textAlign: 'right', wordBreak: 'break-word', fontWeight: 500 }}
      >
        {children}
      </Typography>
    </Box>
  )
}

function SectionHeading({ children }) {
  return (
    <Typography variant="overline" color="text.secondary" component="h2" sx={{ display: 'block' }}>
      {children}
    </Typography>
  )
}

export default function RequestDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)
  const [flash, setFlash] = useState(() => {
    if (location.state?.uploadError) {
      return { type: 'warning', message: location.state.uploadError }
    }
    if (location.state?.created) {
      return { type: 'success', message: 'Request created successfully.' }
    }
    return null
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getRequest(id)
      setRequest(data)
    } catch (err) {
      setError(getApiError(err, 'Unable to load this request.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  function handleUpdated(updated, action) {
    setRequest(updated)
    setHistoryVersion((value) => value + 1)
    setFlash({ type: 'success', message: `Status updated: ${action.label}.` })
  }

  const backTo = user?.role === 'TECHNICIAN' ? '/tasks' : '/requests'
  const backLabel =
    user?.role === 'ADMIN'
      ? 'Back to all requests'
      : user?.role === 'TECHNICIAN'
        ? 'Back to my tasks'
        : 'Back to my requests'

  const backLink = (
    <MuiLink
      component={Link}
      to={backTo}
      underline="hover"
      variant="body2"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        color: 'text.secondary',
        fontWeight: 500,
      }}
    >
      <ArrowBackOutlinedIcon sx={{ fontSize: 16 }} />
      {backLabel}
    </MuiLink>
  )

  if (loading) {
    return (
      <Box>
        {backLink}
        <Box sx={{ mt: 2 }}>
          <LoadingState label="Loading request..." />
        </Box>
      </Box>
    )
  }

  if (error || !request) {
    return (
      <Box>
        {backLink}
        <ErrorAlert message={error || 'Request not found.'} sx={{ mt: 2 }} />
      </Box>
    )
  }

  const creator = request.createdBy
  const assignee = request.assignedTo

  return (
    <Box>
      {backLink}

      {flash && (
        <Alert severity={flash.type} role="status" sx={{ mt: 2 }}>
          {flash.message}
        </Alert>
      )}

      <Box sx={{ mt: 2, mb: 3 }}>
        <Typography
          variant="caption"
          sx={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontWeight: 500,
            color: 'primary.main',
            letterSpacing: '0.03em',
          }}
        >
          {request.requestNo}
        </Typography>
        <Typography variant="h1" sx={{ mt: 0.5 }}>
          {request.title}
        </Typography>
        <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <StatusBadge status={request.status} />
          <PriorityBadge priority={request.priority} />
          <Typography variant="caption" color="text.secondary">
            Created {formatDateTime(request.createdAt)}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(280px, 1fr)' },
          alignItems: 'start',
        }}
      >
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
            <SectionHeading>Description</SectionHeading>
            <Typography
              variant="body1"
              sx={{ mt: 1.5, whiteSpace: 'pre-wrap', color: 'text.primary' }}
            >
              {request.description}
            </Typography>
            {request.resolutionNotes && (
              <Box
                sx={{
                  mt: 2.5,
                  p: 2,
                  borderRadius: 1.5,
                  border: '1px solid #BFDAC9',
                  bgcolor: '#E8F2EC',
                }}
              >
                <Typography
                  variant="overline"
                  component="h3"
                  sx={{ color: '#23573C', display: 'block' }}
                >
                  Resolution Notes
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 1, whiteSpace: 'pre-wrap', color: '#1D4630' }}
                >
                  {request.resolutionNotes}
                </Typography>
              </Box>
            )}
          </Paper>

          <Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
            <Box sx={{ mb: 1.75 }}>
              <SectionHeading>Photos</SectionHeading>
            </Box>
            <RequestAttachments requestId={request.id} />
          </Paper>

          <CommentsSection requestId={request.id} />
        </Box>

        <Box component="aside" sx={{ display: 'grid', gap: 3 }}>
          <AdminRequestControls request={request} onUpdated={handleUpdated} />
          <RequestActions request={request} onUpdated={handleUpdated} />

          <Paper component="section" variant="outlined" sx={{ p: 2.5 }}>
            <SectionHeading>Details</SectionHeading>
            <Box sx={{ mt: 1.5 }}>
              <DetailRow label="Category">{request.categoryName}</DetailRow>
              <DetailRow label="Location">{request.location}</DetailRow>
              <DetailRow label="Created by">
                <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
                  {creator?.name}
                </Box>
                <Box component="span" sx={{ display: 'block', fontSize: '0.75rem', color: 'text.secondary' }}>
                  {creator?.email}
                </Box>
              </DetailRow>
              <DetailRow label="Assigned to">
                {assignee ? (
                  <>
                    <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
                      {assignee.name}
                    </Box>
                    <Box component="span" sx={{ display: 'block', fontSize: '0.75rem', color: 'text.secondary' }}>
                      {assignee.email}
                    </Box>
                  </>
                ) : (
                  <Box component="span" sx={{ color: 'text.disabled', fontWeight: 400 }}>
                    Unassigned
                  </Box>
                )}
              </DetailRow>
              <DetailRow label="Updated">{formatDateTime(request.updatedAt)}</DetailRow>
              {request.resolvedAt && (
                <DetailRow label="Resolved">{formatDateTime(request.resolvedAt)}</DetailRow>
              )}
              {request.closedAt && (
                <DetailRow label="Closed">{formatDateTime(request.closedAt)}</DetailRow>
              )}
            </Box>
          </Paper>

          <HistoryTimeline requestId={request.id} refreshKey={historyVersion} />
        </Box>
      </Box>
    </Box>
  )
}
