import { Box, Paper, Typography } from '@mui/material'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'

function BrandMark({ light = false }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: light ? 'rgba(255,255,255,0.14)' : 'primary.main',
          color: light ? '#F6F2E9' : '#FFFFFF',
          border: light ? '1px solid rgba(255,255,255,0.22)' : 'none',
        }}
      >
        <AssignmentTurnedInOutlinedIcon sx={{ fontSize: 20 }} />
      </Box>
      <Box>
        <Typography
          sx={{
            fontWeight: 700,
            fontSize: '1.08rem',
            letterSpacing: '-0.01em',
            lineHeight: 1.1,
            color: light ? '#FFFFFF' : 'text.primary',
          }}
        >
          Nexora
        </Typography>
        <Typography
          sx={{
            fontSize: '0.65rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: light ? 'rgba(255,255,255,0.62)' : 'text.secondary',
            lineHeight: 1.3,
          }}
        >
          Campus desk
        </Typography>
      </Box>
    </Box>
  )
}

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      <Box
        className="nx-auth-panel"
        sx={{
          display: { xs: 'none', lg: 'flex' },
          width: '44%',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#FFFFFF',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box className="nx-auth-grid" sx={{ position: 'absolute', inset: 0, opacity: 0.9 }} />
        <Box sx={{ position: 'relative' }}>
          <BrandMark light />
        </Box>
        <Box sx={{ position: 'relative', maxWidth: 430 }}>
          <Typography
            variant="overline"
            sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', mb: 1.5 }}
          >
            Institute maintenance desk
          </Typography>
          <Typography
            component="h2"
            sx={{
              fontSize: '2.4rem',
              fontWeight: 600,
              lineHeight: 1.18,
              letterSpacing: '-0.03em',
              color: '#F9F6EF',
            }}
          >
            One place for every campus fix.
          </Typography>
          <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.74)', fontSize: '0.95rem', lineHeight: 1.65 }}>
            Students report what is broken. Technicians work through the queue. The
            college office keeps an eye on the whole picture.
          </Typography>
        </Box>
        <Box sx={{ position: 'relative', display: 'flex', gap: 4 }}>
          <Box>
            <Typography sx={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.88)', fontWeight: 600 }}>
              Report → Assign → Resolve → Confirm
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.52)', mt: 0.25 }}>
              A clear handover at every step.
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 2.5, sm: 4, md: 6 },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 430 }}>
          <Box sx={{ mb: 4, display: { xs: 'block', lg: 'none' } }}>
            <BrandMark />
          </Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', sm: '1.85rem' } }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.6 }}>
              {subtitle}
            </Typography>
          )}
          <Paper
            variant="outlined"
            sx={{
              mt: 3.5,
              p: { xs: 2.5, sm: 3.25 },
              bgcolor: '#FFFFFF',
              boxShadow: '0 1px 2px rgba(28,38,35,0.04)',
            }}
          >
            {children}
          </Paper>
          {footer && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 3, textAlign: 'center', lineHeight: 1.6 }}
            >
              {footer}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  )
}
