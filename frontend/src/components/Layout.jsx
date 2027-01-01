import { useEffect, useState } from 'react'
import {
  Avatar,
  Box,
  ButtonBase,
  Container,
  Divider,
  Drawer,
  Fab,
  IconButton,
  Typography,
} from '@mui/material'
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

function Brand({ onClick }) {
  return (
    <Box
      component={Link}
      to="/"
      onClick={onClick}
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
  )
}

function NavItem({ action, active, onNavigate, onLogout }) {
  const Icon = action.icon
  const isLogout = action.type === 'logout'

  const commonSx = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 1.4,
    px: 1.4,
    py: 1.05,
    borderRadius: 2,
    color: isLogout ? 'error.main' : active ? '#FFFFFF' : 'text.primary',
    bgcolor: active ? 'primary.main' : 'transparent',
    textDecoration: 'none',
    transition: 'background-color 160ms ease, color 160ms ease',
    '&:hover': {
      bgcolor: active ? 'primary.dark' : isLogout ? 'rgba(181, 59, 52, 0.08)' : 'rgba(31, 92, 74, 0.08)',
    },
    '&:focus-visible': {
      outline: '2px solid',
      outlineColor: 'primary.main',
      outlineOffset: 2,
    },
    '& .MuiTouchRipple-root': {
      borderRadius: 2,
    },
  }

  const content = (
    <>
      {action.initials ? (
        <Avatar
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            fontSize: '0.72rem',
            fontWeight: 700,
            bgcolor: active ? 'rgba(255, 255, 255, 0.22)' : 'primary.main',
            color: '#FFFFFF',
          }}
        >
          {action.initials}
        </Avatar>
      ) : (
        Icon && <Icon sx={{ fontSize: 21, flexShrink: 0 }} />
      )}
      <Typography
        component="span"
        sx={{
          fontSize: { xs: '0.92rem', md: '0.88rem' },
          fontWeight: active ? 700 : 600,
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        }}
      >
        {action.label}
      </Typography>
    </>
  )

  if (isLogout) {
    return (
      <ButtonBase
        type="button"
        aria-label="Log out"
        onClick={() => {
          onNavigate()
          onLogout()
        }}
        sx={commonSx}
      >
        {content}
      </ButtonBase>
    )
  }

  return (
    <ButtonBase
      component={Link}
      to={action.to}
      aria-label={
        action.key === 'profile'
          ? `Profile for ${action.userName || 'user'} (${action.userRole || ''})`
          : action.label
      }
      aria-current={active ? 'page' : undefined}
      onClick={onNavigate}
      sx={commonSx}
    >
      {content}
    </ButtonBase>
  )
}

function SidebarContent({
  links,
  pathname,
  user,
  userInitials,
  onNavigate,
  onClose,
  onLogout,
}) {
  const routeActions = [
    ...links.map((link) => ({ ...link, type: 'route' })),
    {
      key: 'profile',
      type: 'route',
      to: '/profile',
      label: 'Profile',
      end: true,
      initials: userInitials,
      userName: user?.name,
      userRole: roleLabel(user?.role),
    },
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          px: 2.25,
          py: 2,
        }}
      >
        <Brand onClick={onNavigate} />
        {onClose && (
          <IconButton
            aria-label="Close navigation menu"
            onClick={onClose}
            size="small"
            sx={{ color: 'text.secondary' }}
          >
            <CloseOutlinedIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
      <Divider />

      <Box
        component="nav"
        aria-label="Main navigation"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 1.25, md: 1.5 },
          py: 1.75,
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {routeActions.map((action) => (
            <NavItem
              key={action.key || action.to}
              action={action}
              active={isNavItemActive(pathname, action)}
              onNavigate={onNavigate}
              onLogout={onLogout}
            />
          ))}
        </Box>

        <Box sx={{ mt: 'auto', pt: 2 }}>
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              gap: 1.25,
              px: 1.25,
              py: 1.1,
              mb: 1,
              borderRadius: 2,
              bgcolor: 'rgba(31, 92, 74, 0.06)',
            }}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                fontSize: '0.76rem',
                fontWeight: 700,
                bgcolor: 'primary.main',
                color: '#FFFFFF',
              }}
            >
              {userInitials}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.25 }}
              >
                {user?.name || 'Account'}
              </Typography>
              <Typography noWrap sx={{ fontSize: '0.72rem', color: 'text.secondary', lineHeight: 1.3 }}>
                {roleLabel(user?.role)}
              </Typography>
            </Box>
          </Box>
          <Divider sx={{ mb: 1 }} />
          <NavItem
            action={{ key: 'logout', type: 'logout', label: 'Log out' }}
            active={false}
            onNavigate={onNavigate}
            onLogout={onLogout}
          />
        </Box>
      </Box>
    </Box>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = NAV_BY_ROLE[user?.role] || []
  const userInitials = initials(user?.name)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const desktopQuery = window.matchMedia('(min-width: 900px)')
    function handleDesktopChange(event) {
      if (event.matches) setMenuOpen(false)
    }
    desktopQuery.addEventListener?.('change', handleDesktopChange)
    return () => desktopQuery.removeEventListener?.('change', handleDesktopChange)
  }, [])

  function handleLogout() {
    setMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const closeMenu = () => setMenuOpen(false)

  const sidebarProps = {
    links,
    pathname: location.pathname,
    user,
    userInitials,
    onLogout: handleLogout,
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: 248,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          alignSelf: 'flex-start',
          height: '100vh',
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'rgba(255, 253, 249, 0.92)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <SidebarContent {...sidebarProps} onNavigate={closeMenu} />
      </Box>

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          pb: { xs: '88px', sm: '84px', md: 0 },
        }}
      >
        <Box component="header" sx={{ display: { md: 'none' } }}>
          <Container maxWidth="lg" sx={{ pt: 2 }}>
            <Brand onClick={closeMenu} />
          </Container>
        </Box>

        <Container
          component="main"
          maxWidth="lg"
          sx={{ flex: 1, pt: { xs: 2, md: 3 }, pb: { xs: 3, md: 4 } }}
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
      </Box>

      <Box
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          left: { xs: 12, sm: 20 },
          bottom: { xs: 12, sm: 20 },
          zIndex: 1300,
        }}
      >
        <Fab
          color="primary"
          className="nx-dial-fab"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="nexora-mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          sx={{
            width: { xs: 50, sm: 56 },
            height: { xs: 50, sm: 56 },
            minHeight: { xs: 50, sm: 56 },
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
      </Box>

      <Drawer
        anchor="left"
        open={menuOpen}
        onClose={closeMenu}
        ModalProps={{ keepMounted: true }}
        slotProps={{
          paper: {
            id: 'nexora-mobile-navigation',
            sx: {
              width: { xs: 'min(300px, 86vw)', sm: 320 },
              maxWidth: '100%',
              bgcolor: '#FFFDF9',
              boxSizing: 'border-box',
            },
          },
        }}
        sx={{ display: { xs: 'block', md: 'none' } }}
      >
        <SidebarContent
          {...sidebarProps}
          onNavigate={closeMenu}
          onClose={closeMenu}
        />
      </Drawer>
    </Box>
  )
}
