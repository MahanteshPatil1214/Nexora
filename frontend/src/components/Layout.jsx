import { useEffect, useRef, useState } from 'react'
import { Box, ButtonBase, Container, Fab, Typography } from '@mui/material'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import AddOutlinedIcon from '@mui/icons-material/AddOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined'
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { roleLabel } from '../utils/roles.js'

const NAV_BY_ROLE = {
  REQUESTER: [
    { to: '/dashboard', label: 'Dashboard', icon: DashboardOutlinedIcon, end: true },
    { to: '/requests', label: 'My Requests', icon: AssignmentOutlinedIcon, end: true },
    { to: '/requests/new', label: 'New Request', icon: AddOutlinedIcon },
  ],
  TECHNICIAN: [
    { to: '/dashboard', label: 'Dashboard', icon: DashboardOutlinedIcon, end: true },
    { to: '/tasks', label: 'My Tasks', icon: BuildOutlinedIcon, end: true },
  ],
  ADMIN: [
    { to: '/dashboard', label: 'Dashboard', icon: DashboardOutlinedIcon, end: true },
    { to: '/requests', label: 'All Requests', icon: AssignmentOutlinedIcon, end: true },
    { to: '/users', label: 'Users', icon: PeopleOutlinedIcon },
    { to: '/departments', label: 'Departments', icon: BusinessOutlinedIcon },
    { to: '/categories', label: 'Categories', icon: CategoryOutlinedIcon },
    { to: '/reports', label: 'Reports', icon: BarChartOutlinedIcon },
    { to: '/audit-logs', label: 'Audit Log', icon: HistoryOutlinedIcon },
  ],
}

function isActivePath(pathname, link) {
  if (link.end) return pathname === link.to
  return pathname === link.to || pathname.startsWith(`${link.to}/`)
}

function isNavItemActive(pathname, link) {
  if (isActivePath(pathname, link)) return true
  return (
    link.to === '/requests' &&
    pathname.startsWith('/requests/') &&
    pathname !== '/requests/new'
  )
}

function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const dialRef = useRef(null)
  const mainButtonRef = useRef(null)
  const links = NAV_BY_ROLE[user?.role] || []
  const userInitials = initials(user?.name)

  useEffect(() => {
    if (!menuOpen) return undefined

    function handlePointerDown(event) {
      if (dialRef.current && !dialRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        mainButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  function handleLogout() {
    setMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const menuActions = [
    ...links.map((link) => ({ ...link, type: 'route' })),
    {
      key: 'profile',
      type: 'route',
      to: '/profile',
      label: 'Profile',
      end: true,
      initials: userInitials,
    },
    { key: 'logout', type: 'logout', label: 'Log out', icon: LogoutOutlinedIcon },
  ]

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        pb: { xs: '88px', md: '84px' },
      }}
    >
      <Container maxWidth="lg" sx={{ pt: { xs: 2, md: 2.5 } }}>
        <Box
          component={Link}
          to="/"
          aria-label="Nexora Campus Desk"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1.25,
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AssignmentTurnedInOutlinedIcon sx={{ fontSize: 17 }} />
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography
              component="span"
              sx={{
                fontWeight: 700,
                fontSize: '0.92rem',
                lineHeight: 1.05,
                letterSpacing: '-0.01em',
                color: 'text.primary',
              }}
            >
              Nexora
            </Typography>
            <Typography
              component="span"
              sx={{
                fontSize: '0.56rem',
                letterSpacing: '0.13em',
                textTransform: 'uppercase',
                color: 'text.secondary',
                lineHeight: 1.2,
              }}
            >
              Campus Desk
            </Typography>
          </Box>
        </Box>
      </Container>

      <Container
        component="main"
        maxWidth="lg"
        sx={{ flex: 1, pt: { xs: 2, md: 2.5 }, pb: { xs: 3, md: 4 } }}
      >
        <Outlet />
      </Container>

      <Box component="footer" sx={{ borderTop: '1px solid', borderColor: 'divider', py: 2, mt: 4 }}>
        <Container maxWidth="lg">
          <Typography variant="caption" color="text.secondary">
            Nexora - Campus maintenance requests
          </Typography>
        </Container>
      </Box>

      <Box
        ref={dialRef}
        sx={{
          position: 'fixed',
          left: { xs: 12, sm: 20, md: 24 },
          bottom: { xs: 12, sm: 20, md: 24 },
          zIndex: 1300,
          display: 'flex',
          flexDirection: 'column-reverse',
          alignItems: 'flex-start',
          gap: { xs: 1, sm: 1.25, md: 1.5 },
          maxWidth: 'calc(100vw - 24px)',
        }}
      >
        <Fab
          ref={mainButtonRef}
          color="primary"
          className="nx-dial-fab"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="nexora-dial-menu"
          onClick={() => setMenuOpen((open) => !open)}
          sx={{
            width: { xs: 50, sm: 54, md: 56 },
            height: { xs: 50, sm: 54, md: 56 },
            minHeight: { xs: 50, sm: 54, md: 56 },
            flexShrink: 0,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            color: '#FFFFFF',
            boxShadow: '0 10px 28px rgba(20, 35, 30, 0.28)',
            transition: 'background-color 160ms ease, box-shadow 160ms ease',
            '&:hover': {
              bgcolor: 'primary.dark',
              boxShadow: '0 12px 32px rgba(20, 35, 30, 0.34)',
            },
            '&:focus-visible': {
              boxShadow: '0 0 0 3px rgba(31, 92, 74, 0.35)',
            },
          }}
        >
          {menuOpen ? (
            <CloseOutlinedIcon sx={{ fontSize: { xs: 22, sm: 24 } }} />
          ) : (
            <MenuIcon sx={{ fontSize: { xs: 22, sm: 24 } }} />
          )}
        </Fab>

        {menuOpen && (
          <Box
            id="nexora-dial-menu"
            component="nav"
            aria-label="Main navigation"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: { xs: 0.85, sm: 1 },
              width: 'max-content',
              maxWidth: { xs: 'calc(100vw - 24px)', sm: 'min(320px, calc(100vw - 40px))' },
              maxHeight: { xs: 'calc(100vh - 96px)', md: 'calc(100vh - 120px)' },
              '@supports (height: 100dvh)': {
                maxHeight: { xs: 'calc(100dvh - 96px)', md: 'calc(100dvh - 120px)' },
              },
              overflowY: 'auto',
              overflowX: 'hidden',
              overscrollBehavior: 'contain',
              scrollbarWidth: 'thin',
              py: 0.25,
              pr: { xs: 0.5, sm: 0.75 },
            }}
          >
            {menuActions.map((action, index) => {
              const active =
                action.type === 'route' && isNavItemActive(location.pathname, action)
              const Icon = action.icon
              const delay = (menuActions.length - 1 - index) * 20
              const isProfile = action.key === 'profile'

              const rowSx = {
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1, sm: 1.25 },
                p: 0,
                m: 0,
                border: 0,
                bgcolor: 'transparent',
                color: 'inherit',
                textDecoration: 'none',
                borderRadius: '999px',
                cursor: 'pointer',
                animationDelay: `${delay}ms`,
                '&:hover .nx-dial-circle': {
                  transform: 'translateY(-1px)',
                  borderColor: 'primary.main',
                },
                '&:hover .nx-dial-label': {
                  borderColor: 'primary.main',
                },
                '&:focus-visible': {
                  outline: 'none',
                },
                '&:focus-visible .nx-dial-circle': {
                  boxShadow: '0 0 0 3px rgba(31, 92, 74, 0.32)',
                },
                '&:focus-visible .nx-dial-label': {
                  borderColor: 'primary.main',
                },
                '& .MuiTouchRipple-root': {
                  borderRadius: '999px',
                },
              }

              const content = (
                <>
                  <Box
                    className="nx-dial-circle"
                    sx={{
                      width: { xs: 42, sm: 48 },
                      height: { xs: 42, sm: 48 },
                      flexShrink: 0,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: active ? 'primary.main' : 'rgba(255, 253, 249, 0.97)',
                      color: active ? '#FFFFFF' : 'primary.main',
                      border: '1px solid',
                      borderColor: active ? 'primary.main' : 'divider',
                      boxShadow: active
                        ? '0 6px 16px rgba(31, 92, 74, 0.28)'
                        : '0 4px 12px rgba(20, 35, 30, 0.12)',
                      transition:
                        'background-color 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms ease',
                    }}
                  >
                    {action.initials ? (
                      <Typography
                        component="span"
                        sx={{
                          fontSize: { xs: '0.76rem', sm: '0.82rem' },
                          fontWeight: 700,
                          letterSpacing: '0.02em',
                          lineHeight: 1,
                        }}
                      >
                        {action.initials}
                      </Typography>
                    ) : (
                      Icon && <Icon sx={{ fontSize: { xs: 20, sm: 22 } }} />
                    )}
                  </Box>
                  <Box
                    className="nx-dial-label"
                    sx={{
                      px: { xs: 1.1, sm: 1.25 },
                      py: { xs: 0.45, sm: 0.55 },
                      borderRadius: '999px',
                      bgcolor: active ? 'primary.main' : 'rgba(255, 253, 249, 0.96)',
                      color: active ? '#FFFFFF' : 'text.primary',
                      border: '1px solid',
                      borderColor: active ? 'primary.main' : 'divider',
                      boxShadow: '0 4px 12px rgba(20, 35, 30, 0.1)',
                      fontSize: { xs: '0.78rem', sm: '0.8rem' },
                      fontWeight: active ? 700 : 600,
                      lineHeight: 1.2,
                      whiteSpace: 'nowrap',
                      transition:
                        'border-color 160ms ease, background-color 160ms ease, color 160ms ease',
                    }}
                  >
                    {action.label}
                  </Box>
                </>
              )

              if (action.type === 'logout') {
                return (
                  <ButtonBase
                    key={action.key}
                    type="button"
                    className="nx-dial-action"
                    aria-label="Log out"
                    onClick={handleLogout}
                    sx={rowSx}
                  >
                    {content}
                  </ButtonBase>
                )
              }

              return (
                <ButtonBase
                  key={action.to}
                  component={Link}
                  to={action.to}
                  className="nx-dial-action"
                  aria-label={
                    isProfile
                      ? `Profile for ${user?.name || 'user'} (${roleLabel(user?.role)})`
                      : action.label
                  }
                  aria-current={active ? 'page' : undefined}
                  title={
                    isProfile
                      ? `${user?.name || 'Profile'} - ${roleLabel(user?.role)}`
                      : undefined
                  }
                  onClick={() => setMenuOpen(false)}
                  sx={rowSx}
                >
                  {content}
                </ButtonBase>
              )
            })}
          </Box>
        )}
      </Box>
    </Box>
  )
}
