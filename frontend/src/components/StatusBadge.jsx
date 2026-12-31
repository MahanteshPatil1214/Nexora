import { Chip } from '@mui/material'

const STATUS_STYLES = {
  OPEN: { color: '#235B73', bg: '#E7F0F5', border: '#C4DAE5' },
  ASSIGNED: { color: '#245A47', bg: '#E6F0EC', border: '#C3DBCD' },
  IN_PROGRESS: { color: '#7A4E11', bg: '#FAF0DD', border: '#EAD2A4' },
  RESOLVED: { color: '#23603F', bg: '#E6F2EA', border: '#BFDAC9' },
  CLOSED: { color: '#4A554F', bg: '#ECEAE4', border: '#D8D3C7' },
  REJECTED: { color: '#862C25', bg: '#F8E6E4', border: '#EBC0BB' },
  CANCELLED: { color: '#6E6A61', bg: '#F1EEE8', border: '#DDD8CC' },
  REOPENED: { color: '#8B3A2C', bg: '#F8EAE5', border: '#E9C8BD' },
}

const STATUS_LABELS = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  REOPENED: 'Reopened',
}

export default function StatusBadge({ status, size = 'small' }) {
  const tone = STATUS_STYLES[status] || STATUS_STYLES.CLOSED
  return (
    <Chip
      size={size}
      label={STATUS_LABELS[status] || status}
      variant="outlined"
      sx={{
        color: tone.color,
        bgcolor: tone.bg,
        borderColor: tone.border,
        '& .MuiChip-label': { px: 1.1 },
      }}
    />
  )
}
