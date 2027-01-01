import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute.jsx'

const authState = vi.hoisted(() => ({
  user: null,
  isAuthenticated: false,
  initializing: false,
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => authState,
}))

function LoginScreen() {
  const location = useLocation()
  return <div>Login screen from {location.state?.from ?? 'nowhere'}</div>
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/" element={<div>Home screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Dashboard screen</div>} />
        </Route>
        <Route element={<ProtectedRoute roles={['ADMIN']} />}>
          <Route path="/users" element={<div>Users screen</div>} />
          <Route path="/audit-logs" element={<div>Audit screen</div>} />
        </Route>
        <Route path="*" element={<div>Not found</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    authState.user = null
    authState.isAuthenticated = false
    authState.initializing = false
  })

  it('shows the loading screen while the session is being restored', () => {
    authState.initializing = true

    renderAt('/dashboard')

    expect(screen.getByText('Loading Nexora...')).toBeInTheDocument()
  })

  it('redirects unauthenticated users to /login with the requested path', () => {
    renderAt('/users')

    expect(screen.getByText('Login screen from /users')).toBeInTheDocument()
  })

  it('redirects authenticated users who lack the required role to the dashboard', () => {
    authState.isAuthenticated = true
    authState.user = { email: 'student@example.com', role: 'REQUESTER' }

    renderAt('/users')

    expect(screen.getByText('Home screen')).toBeInTheDocument()
  })

  it('renders protected pages for the allowed role', () => {
    authState.isAuthenticated = true
    authState.user = { email: 'admin@example.com', role: 'ADMIN' }

    const { unmount } = renderAt('/audit-logs')
    expect(screen.getByText('Audit screen')).toBeInTheDocument()
    unmount()

    renderAt('/dashboard')
    expect(screen.getByText('Dashboard screen')).toBeInTheDocument()
  })
})
