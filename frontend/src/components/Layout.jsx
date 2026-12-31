import { useState } from 'react'
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { roleLabel } from '../utils/roles.js'

const NAV_BY_ROLE = {
  REQUESTER: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/requests', label: 'My Requests', end: true },
    { to: '/requests/new', label: 'New Request' },
  ],
  TECHNICIAN: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/tasks', label: 'My Tasks', end: true },
  ],
  ADMIN: [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/requests', label: 'All Requests', end: true },
    { to: '/users', label: 'Users' },
    { to: '/departments', label: 'Departments' },
    { to: '/categories', label: 'Categories' },
    { to: '/reports', label: 'Reports' },
  ],
}

function isActivePath(pathname, link) {
  if (link.end) return pathname === link.to
  return pathname === link.to || pathname.startsWith(`${link.to}/`)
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
  const [drawerOpen, setDrawerOpen] = useState(false)
  const links = NAV_BY_ROLE[user?.role] || []

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  const navButton = (link, mobile = false) => {
    const active = isActivePath(location.pathname, link)
    if (mobile) {
      return (
        <ListItemButton
          key={`${link.to}-${link.label}`}
          component={Link}
          to={link.to}
          selected={active}
          onClick={() => setDrawerOpen(false)}
          sx={{
            borderRadius: 1.5,
            mb: 0.25,
            '&.Mui-selected': { bgcolor: 'rgba(31,92,74,0.09)', color: 'primary.main' },
          }}
        >
          <ListItemText
            primary={link.label}
            slotProps={{
              primary: { sx: { fontSize: '0.89rem', fontWeight: active ? 600 : 500 } },
            }}
          />
        </ListItemButton>
      )
    }
    return (
      <Button
        key={link.to}
        component={Link}
        to={link.to}
        color="inherit"
        sx={{
          px: 1.4,
          py: 0.5,
          minHeight: 36,
          borderRadius: 0,
          borderBottom: '2px solid',
          borderColor: active ? 'primary.main' : 'transparent',
          color: active ? 'primary.main' : 'text.secondary',
          fontWeight: active ? 600 : 500,
          '&:hover': { bgcolor: 'transparent', color: 'text.primary' },
        }}
      >
        {link.label}
      </Button>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky">
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 58, md: 62 }, gap: 2 }}>
            <Box
              component={Link}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.1,
                textDecoration: 'none',
                mr: 1.5,
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: 1.25,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AssignmentTurnedInOutlinedIcon sx={{ fontSize: 18 }} />
              </Box>
              <Box>
                <Typography
                  sx={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.05, letterSpacing: '-0.01em' }}
                >
                  Nexora
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    letterSpacing: '0.13em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    lineHeight: 1.25,
                    display: { xs: 'none', sm: 'block' },
                  }}
                >
                  Campus desk
                </Typography>
              </Box>
            </Box>

            <Box
              component="nav"
              aria-label="Main navigation"
              sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.25, flex: 1 }}
            >
              {links.map((link) => navButton(link))}
            </Box>

            <Box sx={{ flex: 1, display: { xs: 'block', md: 'none' } }} />

            {user && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box
                  component={Link}
                  to="/profile"
                  title="Profile"
                  sx={{
                    display: { xs: 'none', sm: 'flex' },
                    alignItems: 'center',
                    gap: 1.1,
                    textDecoration: 'none',
                    px: 1,
                    py: 0.5,
                    borderRadius: 1.5,
                    '&:hover': { bgcolor: 'rgba(28,38,35,0.05)' },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 30,
                      height: 30,
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      bgcolor: 'primary.light',
                      color: '#fff',
                    }}
                  >
                    {initials(user.name)}
                  </Avatar>
                  <Box sx={{ display: { xs: 'none', lg: 'block' }, lineHeight: 1.2 }}>
                    <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2 }}>
                      {user.name}
                    </Typography>
                    <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', lineHeight: 1.25 }}>
                      {roleLabel(user.role)}
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  size="small"
                  label={roleLabel(user.role)}
                  sx={{
                    display: { xs: 'none', md: 'inline-flex', lg: 'none' },
                    bgcolor: 'rgba(31,92,74,0.08)',
                    color: 'primary.main',
                  }}
                />
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<LogoutOutlinedIcon sx={{ fontSize: 17 }} />}
                  onClick={handleLogout}
                  sx={{
                    color: 'text.secondary',
                    border: '1px solid',
                    borderColor: 'divider',
                    px: 1.3,
                    '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.5 } },
                    minWidth: { xs: 36, sm: 'auto' },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Log out
                  </Box>
                </Button>
                <IconButton
                  size="small"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation"
                  sx={{ display: { xs: 'inline-flex', md: 'none' }, border: '1px solid', borderColor: 'divider' }}
                >
                  <MenuIcon fontSize="small" />
                </IconButton>
              </Box>
            )}
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 260, p: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Menu
          </Typography>
          <Divider sx={{ my: 1.5 }} />
          <List disablePadding>
            {links.map((link) => navButton(link, true))}
            <ListItemButton
              component={Link}
              to="/profile"
              selected={location.pathname === '/profile'}
              onClick={() => setDrawerOpen(false)}
              sx={{
                borderRadius: 1.5,
                '&.Mui-selected': { bgcolor: 'rgba(31,92,74,0.09)', color: 'primary.main' },
              }}
            >
              <ListItemText
                primary="Profile"
                slotProps={{ primary: { sx: { fontSize: '0.89rem', fontWeight: 500 } } }}
              />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      <Container component="main" maxWidth="lg" sx={{ flex: 1, py: { xs: 3, md: 4 } }}>
        <Outlet />
      </Container>

      <Box
        component="footer"
        sx={{ borderTop: '1px solid', borderColor: 'divider', py: 2, mt: 4 }}
      >
        <Container maxWidth="lg">
          <Typography variant="caption" color="text.secondary">
            Nexora · Campus maintenance requests
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
