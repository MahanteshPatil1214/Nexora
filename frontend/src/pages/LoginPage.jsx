import { useState } from 'react'
import { Alert, Box, Button, InputAdornment, Link as MuiLink, TextField, Typography } from '@mui/material'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import MailOutlinedIcon from '@mui/icons-material/MailOutlined'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import DemoLoginPanel from '../components/DemoLoginPanel.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const PORTALS = {
  student: {
    role: 'REQUESTER',
    label: 'Student',
    title: 'Student sign in',
    subtitle: 'Raise a request for anything broken on campus and follow its progress.',
    icon: SchoolOutlinedIcon,
    tone: { bg: '#E6F0EC', fg: '#1F5C4A', border: '#C6DDD3', button: 'primary' },
  },
  technician: {
    role: 'TECHNICIAN',
    label: 'Technician',
    title: 'Technician sign in',
    subtitle: 'Open your assigned queue and move each job from assigned to resolved.',
    icon: BuildOutlinedIcon,
    tone: { bg: '#F8EBE2', fg: '#9A4E29', border: '#EAD0BE', button: 'secondary' },
  },
  admin: {
    role: 'ADMIN',
    label: 'College Admin',
    title: 'College Admin sign in',
    subtitle: 'Assign technicians, manage accounts and review institute-wide reports.',
    icon: AdminPanelSettingsOutlinedIcon,
    tone: { bg: '#EAF0F3', fg: '#2D5C70', border: '#CBDCE4', button: 'primary' },
  },
}

export default function LoginPage({ portal = 'student' }) {
  const config = PORTALS[portal] || PORTALS.student
  const PortalIcon = config.icon
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.message || '')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      await login(email, password, config.role)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const isStudent = portal === 'student'

  return (
    <AuthShell
      title={config.title}
      subtitle={config.subtitle}
      footer={
        isStudent ? (
          <>
            New student?{' '}
            <MuiLink component={Link} to="/register" underline="hover" variant="body2">
              Create a student account
            </MuiLink>
          </>
        ) : portal === 'admin' ? (
          <span>
            Use the email and password set in{' '}
            <Box component="code" sx={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.75rem', color: 'text.primary' }}>
              ADMIN_EMAIL
            </Box>{' '}
            and{' '}
            <Box component="code" sx={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.75rem', color: 'text.primary' }}>
              ADMIN_PASSWORD
            </Box>
            .
          </span>
        ) : (
          <span>Technician logins are issued by your college admin from the Users page.</span>
        )
      }
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 1.5,
          py: 1.25,
          mb: 2.5,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: config.tone.border,
          bgcolor: config.tone.bg,
          color: config.tone.fg,
        }}
      >
        <PortalIcon sx={{ fontSize: 22, flexShrink: 0 }} />
        <Box>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.3 }}>
            Signing in as {config.label}
          </Typography>
          <Typography sx={{ fontSize: '0.71rem', opacity: 0.82, lineHeight: 1.35 }}>
            Accounts from another role will be turned away here.
          </Typography>
        </Box>
      </Box>

      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {notice && (
          <Alert severity="success" role="status">
            {notice}
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          fullWidth
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@college.edu"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <MailOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          fullWidth
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />

        <Button
          type="submit"
          variant="contained"
          color={config.tone.button}
          size="large"
          fullWidth
          disabled={submitting}
          sx={{ mt: 0.5, py: 1.1 }}
        >
          {submitting ? 'Signing in...' : `Sign in as ${config.label}`}
        </Button>

        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          <MuiLink component={Link} to="/login" underline="hover" color="text.secondary" sx={{ fontWeight: 500 }}>
            ← Back to all sign-in options
          </MuiLink>
        </Typography>
      </Box>
      <DemoLoginPanel onlyRole={config.role} />
    </AuthShell>
  )
}
