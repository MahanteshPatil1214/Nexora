import { Box, Button, Typography } from '@mui/material'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 3,
        bgcolor: 'background.default',
      }}
    >
      <Typography
        sx={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '0.8rem',
          letterSpacing: '0.16em',
          color: 'primary.main',
        }}
      >
        404
      </Typography>
      <Typography variant="h1" sx={{ mt: 1.5 }}>
        This page is not on the board
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 400 }}>
        The link may be out of date, or the page has been moved somewhere else.
      </Typography>
      <Button component={Link} to="/" variant="contained" sx={{ mt: 3.5 }}>
        Back to dashboard
      </Button>
    </Box>
  )
}
