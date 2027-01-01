import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const FEATURES = [
  {
    icon: AssignmentOutlinedIcon,
    title: 'One clear request timeline',
    description:
      'Every report keeps its history in one place - who raised it, who picked it up, and what changed along the way.',
  },
  {
    icon: BarChartOutlinedIcon,
    title: 'The right desk for every role',
    description:
      'Students report issues, technicians work their assigned queue, and the college office keeps a live view of campus.',
  },
  {
    icon: HistoryOutlinedIcon,
    title: 'Accountable by default',
    description:
      'Departments, categories and an audit log keep handovers tidy and make every action easy to trace.',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Report',
    description: 'A student describes the problem and picks the right category.',
  },
  {
    number: '02',
    title: 'Assign',
    description: 'The college admin routes the request to a department and technician.',
  },
  {
    number: '03',
    title: 'Resolve',
    description: 'The technician updates progress from assignment through completion.',
  },
  {
    number: '04',
    title: 'Confirm',
    description: 'The student reviews the fix and closes the loop on the request.',
  },
]

const DESKS = [
  {
    key: 'student',
    label: 'Student',
    description: 'Raise a request for anything broken on campus and follow its progress.',
    to: '/login/student',
    action: 'Student sign in',
    icon: SchoolOutlinedIcon,
    tone: { bg: '#E6F0EC', fg: '#1F5C4A', border: '#C6DDD3' },
  },
  {
    key: 'technician',
    label: 'Technician',
    description: 'Open your assigned queue and move each job from assigned to resolved.',
    to: '/login/technician',
    action: 'Technician sign in',
    icon: BuildOutlinedIcon,
    tone: { bg: '#F8EBE2', fg: '#9A4E29', border: '#EAD0BE' },
  },
  {
    key: 'admin',
    label: 'College Admin',
    description: 'Assign technicians, manage accounts and review institute-wide reports.',
    to: '/login/admin',
    action: 'Admin sign in',
    icon: AdminPanelSettingsOutlinedIcon,
    tone: { bg: '#EAF0F3', fg: '#2D5C70', border: '#CBDCE4' },
  },
]

const TIMELINE = [
  { label: 'Reported by student', meta: 'Computer Lab B', done: true },
  { label: 'Assigned to technician', meta: 'Electrical team', done: true },
  { label: 'Repair in progress', meta: 'Updated just now', active: true },
  { label: 'Resolved and confirmed', meta: 'Waiting for handover', done: false },
]

function BrandMark() {
  return (
    <Box
      component={Link}
      to="/"
      aria-label="Nexora Campus Desk home"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'primary.main',
          color: '#FFFFFF',
          flexShrink: 0,
        }}
      >
        <AssignmentTurnedInOutlinedIcon sx={{ fontSize: 20 }} />
      </Box>
      <Box>
        <Typography
          sx={{
            fontWeight: 700,
            fontSize: '1.05rem',
            letterSpacing: '-0.01em',
            lineHeight: 1.1,
            color: 'text.primary',
          }}
        >
          Nexora
        </Typography>
        <Typography
          sx={{
            fontSize: '0.63rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'text.secondary',
            lineHeight: 1.3,
          }}
        >
          Campus desk
        </Typography>
      </Box>
    </Box>
  )
}

export default function LandingPage() {
  const { isAuthenticated, initializing } = useAuth()

  if (initializing) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.5,
          bgcolor: 'background.default',
        }}
      >
        <CircularProgress size={22} thickness={5} />
        <Typography variant="body2" color="text.secondary">
          Loading Nexora...
        </Typography>
      </Box>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'rgba(255, 253, 249, 0.9)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            minHeight: { xs: 64, sm: 72 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <BrandMark />
          <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} alignItems="center">
            <Button
              component={Link}
              to="/login"
              variant="text"
              size="small"
              sx={{ px: { xs: 1.25, sm: 1.75 }, color: 'text.primary' }}
            >
              Sign in
            </Button>
            <Button
              component={Link}
              to="/register"
              variant="contained"
              size="small"
              sx={{ px: { xs: 1.5, sm: 2 } }}
            >
              Get started
            </Button>
          </Stack>
        </Container>
      </Box>

      <Box component="main" sx={{ flex: 1 }}>
        <Container maxWidth="lg" sx={{ pt: { xs: 5, sm: 7, md: 9 }, pb: { xs: 6, md: 9 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' },
              gap: { xs: 5, md: 6, lg: 7 },
              alignItems: 'center',
            }}
          >
            <Box>
              <Typography
                variant="overline"
                sx={{ color: 'primary.main', display: 'block', mb: 1.5 }}
              >
                Campus maintenance, organized
              </Typography>
              <Typography
                component="h1"
                sx={{
                  fontSize: { xs: '2.1rem', sm: '2.7rem', md: '3.1rem' },
                  fontWeight: 600,
                  lineHeight: 1.12,
                  letterSpacing: '-0.035em',
                  color: 'text.primary',
                }}
              >
                Report it once.
                <Box component="span" sx={{ display: 'block', color: 'primary.main' }}>
                  Track every fix across campus.
                </Box>
              </Typography>
              <Typography
                component="p"
                sx={{
                  mt: 2.5,
                  maxWidth: 560,
                  fontSize: { xs: '0.98rem', md: '1.04rem' },
                  lineHeight: 1.7,
                  color: 'text.secondary',
                }}
              >
                Nexora connects students, maintenance technicians and the college office
                in one clear workflow - from the first complaint to the final confirmation.
              </Typography>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.25}
                sx={{ mt: 3.5, alignItems: { xs: 'stretch', sm: 'center' } }}
              >
                <Button
                  component={Link}
                  to="/login"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                  sx={{ py: 1.2, px: 2.5 }}
                >
                  Sign in to your desk
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="outlined"
                  size="large"
                  sx={{ py: 1.2, px: 2.5 }}
                >
                  Create student account
                </Button>
              </Stack>

              <Stack
                direction="row"
                flexWrap="wrap"
                useFlexGap
                spacing={1}
                sx={{ mt: 3.5 }}
              >
                {['Student requests', 'Technician queue', 'Admin oversight'].map((item) => (
                  <Chip
                    key={item}
                    icon={<CheckCircleOutlinedIcon />}
                    label={item}
                    variant="outlined"
                    sx={{
                      bgcolor: 'rgba(255, 253, 249, 0.7)',
                      borderColor: 'divider',
                      color: 'text.secondary',
                      '& .MuiChip-icon': { color: 'primary.main', fontSize: 16 },
                    }}
                  />
                ))}
              </Stack>
            </Box>

            <Box
              className="nx-auth-panel"
              sx={{
                position: 'relative',
                overflow: 'hidden',
                borderRadius: 3,
                p: { xs: 2.25, sm: 3 },
                minHeight: { xs: 380, sm: 430 },
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: '#FFFFFF',
                boxShadow: '0 24px 60px rgba(15, 39, 32, 0.22)',
              }}
            >
              <Box className="nx-auth-grid" sx={{ position: 'absolute', inset: 0, opacity: 0.85 }} />
              <Box
                sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                }}
              >
                <Typography
                  variant="overline"
                  sx={{ color: 'rgba(255,255,255,0.62)' }}
                >
                  Request preview
                </Typography>
                <Chip
                  label="In progress"
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.14)',
                    color: '#F6F2E9',
                    border: '1px solid rgba(255,255,255,0.16)',
                  }}
                />
              </Box>

              <Paper
                sx={{
                  position: 'relative',
                  mt: 3,
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 2.5,
                  bgcolor: 'rgba(255, 253, 249, 0.97)',
                  color: 'text.primary',
                  boxShadow: '0 18px 40px rgba(9, 24, 19, 0.24)',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 2,
                    pb: 1.75,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: '0.68rem',
                        letterSpacing: '0.08em',
                        color: 'text.secondary',
                      }}
                    >
                      NX-2041
                    </Typography>
                    <Typography sx={{ mt: 0.4, fontWeight: 700, fontSize: '0.96rem' }}>
                      Projector not turning on
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Computer Lab B - Reported by a student
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      bgcolor: 'warning.light',
                      color: 'warning.dark',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Assigned
                  </Box>
                </Box>

                <Stack spacing={1.4} sx={{ pt: 1.75 }}>
                  {TIMELINE.map((step) => (
                    <Box
                      key={step.label}
                      sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}
                    >
                      <Box
                        sx={{
                          mt: 0.25,
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: step.done
                            ? 'primary.main'
                            : step.active
                              ? 'warning.light'
                              : 'background.default',
                          border: step.done
                            ? 'none'
                            : step.active
                              ? '1px solid'
                              : '1px solid',
                          borderColor: step.active ? 'warning.main' : 'divider',
                          color: step.done ? '#FFFFFF' : step.active ? 'warning.dark' : 'text.secondary',
                          fontSize: '0.6rem',
                          fontWeight: 700,
                        }}
                      >
                        {step.done ? <CheckCircleOutlinedIcon sx={{ fontSize: 15 }} /> : step.active ? '3' : '4'}
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: '0.82rem',
                            fontWeight: step.active ? 700 : 600,
                            lineHeight: 1.3,
                           color: step.done || step.active ? 'text.primary' : 'text.secondary',
                          }}
                        >
                          {step.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {step.meta}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Paper>

              <Typography
                sx={{
                  position: 'relative',
                  mt: 2.5,
                  fontSize: '0.74rem',
                  color: 'rgba(255,255,255,0.58)',
                }}
              >
                Report - Assign - Resolve - Confirm
              </Typography>
            </Box>
          </Box>
        </Container>

        <Box sx={{ bgcolor: 'rgba(255, 253, 249, 0.58)', borderTop: '1px solid', borderColor: 'divider' }}>
          <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
            <Box sx={{ maxWidth: 620, mb: { xs: 3.5, md: 4.5 } }}>
              <Typography variant="overline" sx={{ color: 'primary.main' }}>
                Built for the whole campus
              </Typography>
              <Typography variant="h2" sx={{ mt: 0.75 }}>
                A simple shared record for every fix
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
                No lost messages or paper slips. Everyone sees the same status, owner and next step.
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                gap: 2.25,
              }}
            >
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <Paper
                    key={feature.title}
                    variant="outlined"
                    sx={{
                      p: { xs: 2.5, md: 3 },
                      height: '100%',
                      bgcolor: 'rgba(255, 255, 255, 0.78)',
                    }}
                  >
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'primary.light',
                        color: '#FFFFFF',
                        mb: 2,
                      }}
                    >
                      <Icon sx={{ fontSize: 22 }} />
                    </Box>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.98rem' }}>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {feature.description}
                    </Typography>
                  </Paper>
                )
              })}
            </Box>
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
          <Box sx={{ maxWidth: 620, mb: { xs: 3.5, md: 4.5 } }}>
            <Typography variant="overline" sx={{ color: 'primary.main' }}>
              How it works
            </Typography>
            <Typography variant="h2" sx={{ mt: 0.75 }}>
              From first report to final handover
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
              gap: 2.25,
            }}
          >
            {STEPS.map((step) => (
              <Paper
                key={step.number}
                variant="outlined"
                sx={{ p: { xs: 2.5, md: 2.75 }, bgcolor: 'rgba(255, 255, 255, 0.78)' }}
              >
                <Typography
                  sx={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: '0.76rem',
                    fontWeight: 500,
                    color: 'primary.main',
                    letterSpacing: '0.06em',
                  }}
                >
                  {step.number}
                </Typography>
                <Typography sx={{ mt: 1, fontWeight: 700, fontSize: '1rem' }}>
                  {step.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                  {step.description}
                </Typography>
              </Paper>
            ))}
          </Box>
        </Container>

        <Container maxWidth="lg" sx={{ pb: { xs: 7, md: 10 } }}>
          <Box
            sx={{
              borderRadius: 3,
              p: { xs: 3, sm: 4, md: 5 },
              bgcolor: '#FFFDF9',
              border: '1px solid',
              borderColor: 'divider',
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '0.85fr 1.15fr' },
              gap: { xs: 3.5, lg: 5 },
              alignItems: 'center',
            }}
          >
            <Box>
              <Typography variant="overline" sx={{ color: 'primary.main' }}>
                Choose your desk
              </Typography>
              <Typography variant="h2" sx={{ mt: 0.75 }}>
                Sign in where your work happens
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
                Each role has a focused workspace. New students can create an account in under a minute.
              </Typography>
              <Button
                component={Link}
                to="/register"
                variant="outlined"
                endIcon={<ArrowForwardIcon />}
                sx={{ mt: 2.5 }}
              >
                Create student account
              </Button>
            </Box>

            <Stack spacing={1.5}>
              {DESKS.map((desk) => {
                const Icon = desk.icon
                return (
                  <Paper
                    key={desk.key}
                    variant="outlined"
                    sx={{
                      overflow: 'hidden',
                      transition: 'border-color 140ms ease, transform 140ms ease',
                      '&:hover': { borderColor: 'primary.main', transform: 'translateY(-1px)' },
                    }}
                  >
                    <Box
                      component={Link}
                      to={desk.to}
                      aria-label={desk.action}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.75,
                        px: { xs: 1.75, sm: 2.25 },
                        py: 1.75,
                        textDecoration: 'none',
                        color: 'inherit',
                        '&:hover': { bgcolor: '#FAF8F3' },
                        '&:hover .nx-desk-arrow': {
                          color: 'primary.main',
                          transform: 'translateX(2px)',
                        },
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
                          bgcolor: desk.tone.bg,
                          color: desk.tone.fg,
                          border: '1px solid',
                          borderColor: desk.tone.border,
                        }}
                      >
                        <Icon sx={{ fontSize: 22 }} />
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.3 }}>
                          {desk.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                          {desk.description}
                        </Typography>
                      </Box>
                      <ArrowForwardIcon
                        className="nx-desk-arrow"
                        sx={{ fontSize: 18, color: '#A39C8E', transition: 'all 140ms ease', flexShrink: 0 }}
                      />
                    </Box>
                  </Paper>
                )
              })}
            </Stack>
          </Box>
        </Container>
      </Box>

      <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', py: 2.5 }}>
        <Container
          maxWidth="lg"
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Nexora - Campus maintenance requests
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Report - Assign - Resolve - Confirm
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
