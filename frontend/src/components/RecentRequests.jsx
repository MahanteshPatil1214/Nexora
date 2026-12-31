import { Link as MuiLink, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { formatDateTime } from '../utils/format.js'
import PriorityBadge from './PriorityBadge.jsx'
import StatusBadge from './StatusBadge.jsx'
import { EmptyState } from './StateViews.jsx'

export default function RecentRequests({ requests, emptyTitle, emptyDescription }) {
  if (!requests?.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" sx={{ minWidth: 640 }}>
        <TableHead>
          <TableRow>
            <TableCell>Request</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Updated</TableCell>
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
                    fontSize: '0.78rem',
                    color: 'primary.main',
                  }}
                >
                  {request.requestNo}
                </MuiLink>
                <Typography variant="body2" sx={{ fontWeight: 600, maxWidth: 420 }} noWrap>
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
              <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                {formatDateTime(request.updatedAt || request.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
