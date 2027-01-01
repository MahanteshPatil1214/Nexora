import { Box, ButtonBase, Paper, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import { Link, Navigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import DemoLoginPanel from '../components/DemoLoginPanel.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const PORTALS = [
  {
    key: 'student',
    label: 'Student',
    description: 'Report campus issues and follow them until they are fixed.',
    to: '/login/student',
    icon: SchoolOutlinedIcon,
    tone: { bg: '#E6F0EC', fg: '#1F5C4A', border: '#C6DDD3' },
  },
  {
    key: 'technician',
    label: 'Technician',
    description: 'Pick up assigned work and update progress from the field.',
    to: '/login/technician',
    icon: BuildOutlinedIcon,
    tone: { bg: '#F8EBE2', fg: '#9A4E29', border: '#EAD0BE' },
  },
  {
    key: 'admin',
    label: 'College Admin',
    description: 'Assign technicians and keep an eye on the whole institute.',
    to: '/login/admin',
    icon: AdminPanelSettingsOutlinedIcon,
    tone: { bg: '#EAF0F3', fg: '#2D5C70', border: '#CBDCE4' },
  },
]

export default function LoginLandingPage() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthShell
      title="Sign in to Nexora"
      subtitle="Pick the desk that matches your role. Each role has its own sign-in."
      footer={
        <>
          New student?{' '}
          <Typography
            component={Link}
            to="/register"
            variant="body2"
            sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
          >
            Create a student account
          </Typography>
        </>
      }
    >
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {PORTALS.map((portal) => {
          const Icon = portal.icon
          return (
            <Paper
              key={portal.key}
              variant="outlined"
              sx={{ overflow: 'hidden', transition: 'border-color 140ms ease, background-color 140ms ease' }}
            >
              <ButtonBase
                component={Link}
                to={portal.to}
                sx={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.75,
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  px: 1.75,
                  py: 1.75,
                  '&:hover': { bgcolor: '#FAF8F3' },
                  '&:hover .nx-portal-arrow': { color: 'primary.main', transform: 'translateX(2px)' },
                }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    flexShrink: 0,
                    borderRadius: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: portal.tone.bg,
                    color: portal.tone.fg,
                    border: '1px solid',
                    borderColor: portal.tone.border,
                  }}
                >
                  <Icon sx={{ fontSize: 22 }} />
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.3 }}>
                    {portal.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                    {portal.description}
                  </Typography>
                </Box>
                <ArrowForwardIcon
                  className="nx-portal-arrow"
                  sx={{ fontSize: 18, color: '#A39C8E', transition: 'all 140ms ease', flexShrink: 0 }}
                />
              </ButtonBase>
            </Paper>
          )
        })}
      </Box>
      <DemoLoginPanel />
    </AuthShell>
  )
}
