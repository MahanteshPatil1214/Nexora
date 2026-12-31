import { Chip } from '@mui/material'

const PRIORITY_STYLES = {
  LOW: { color: '#56615B', bg: '#F0EEE8', border: '#DAD5C9' },
  MEDIUM: { color: '#28546A', bg: '#E8F0F4', border: '#C6D9E2' },
  HIGH: { color: '#7D4E11', bg: '#FAF0DD', border: '#EAD2A4' },
  CRITICAL: { color: '#862C25', bg: '#F8E6E4', border: '#EBC0BB' },
}

const PRIORITY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

export default function PriorityBadge({ priority }) {
  const tone = PRIORITY_STYLES[priority] || PRIORITY_STYLES.LOW
  return (
    <Chip
      size="small"
      label={PRIORITY_LABELS[priority] || priority}
      variant="outlined"
      sx={{
        color: tone.color,
        bgcolor: tone.bg,
        borderColor: tone.border,
        fontWeight: 600,
        '& .MuiChip-label': { px: 1.1 },
      }}
    />
  )
}
