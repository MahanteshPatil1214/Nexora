import { Box, CircularProgress, Paper, Typography } from '@mui/material'
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined'

export function LoadingState({ label = 'Loading...' }) {
  return (
    <Paper
      variant="outlined"
      role="status"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        py: 5,
        px: 2,
        color: 'text.secondary',
      }}
    >
      <CircularProgress size={18} thickness={5} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Paper>
  )
}

export function EmptyState({ title, description, children }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderStyle: 'dashed',
        borderColor: '#D4CEC1',
        bgcolor: 'rgba(255,255,255,0.65)',
        py: 5,
        px: 3,
        textAlign: 'center',
      }}
    >
      <InboxOutlinedIcon sx={{ fontSize: 30, color: '#A59E90', mb: 1 }} />
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 440, mx: 'auto' }}>
          {description}
        </Typography>
      )}
      {children && <Box sx={{ mt: 2.5 }}>{children}</Box>}
    </Paper>
  )
}
