import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import theme from '../theme.js'
import LandingPage from './LandingPage.jsx'

const auth = vi.hoisted(() => ({
  isAuthenticated: false,
  initializing: false,
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth,
}))

function renderLanding() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<div>Dashboard screen</div>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('LandingPage', () => {
  beforeEach(() => {
    auth.isAuthenticated = false
    auth.initializing = false
  })

  it('shows the public landing page with sign-in and registration links', () => {
    renderLanding()

    expect(screen.getByRole('heading', { name: /Report it once/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Sign in to your desk/i })).toHaveAttribute('href', '/login')
    const registerLinks = screen.getAllByRole('link', { name: /Create student account/i })
    expect(registerLinks.length).toBeGreaterThan(0)
    for (const link of registerLinks) {
      expect(link).toHaveAttribute('href', '/register')
    }
    expect(screen.getByRole('link', { name: /Student sign in/i })).toHaveAttribute(
      'href',
      '/login/student',
    )
    expect(screen.getByRole('link', { name: /Technician sign in/i })).toHaveAttribute(
      'href',
      '/login/technician',
    )
    expect(screen.getByRole('link', { name: /Admin sign in/i })).toHaveAttribute(
      'href',
      '/login/admin',
    )
  })

  it('redirects authenticated users to the dashboard', () => {
    auth.isAuthenticated = true

    renderLanding()

    expect(screen.getByText('Dashboard screen')).toBeInTheDocument()
  })
})
