import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import theme from '../theme.js'
import ProfilePage from './ProfilePage.jsx'
import { changePassword } from '../api/auth.js'

const auth = vi.hoisted(() => ({
  user: null,
  refreshProfile: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth,
}))

vi.mock('../api/auth.js', () => ({
  changePassword: vi.fn(),
}))

function LoginDestination() {
  const location = useLocation()
  return <div>Login destination: {location.state?.message ?? 'no message'}</div>
}

function renderProfile() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/login/admin" element={<LoginDestination />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

async function fillPasswordForm(user) {
  await user.type(screen.getByLabelText('Current password'), 'old-password-123')
  await user.type(screen.getByLabelText('New password'), 'new-password-456')
  await user.type(screen.getByLabelText('Confirm new password'), 'new-password-456')
  await user.click(screen.getByRole('button', { name: 'Change password' }))
}

describe('ProfilePage password change', () => {
  beforeEach(() => {
    auth.user = {
      id: 1,
      name: 'College Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      departmentName: 'Administration',
      active: true,
      createdAt: '2026-01-01T10:00:00',
    }
    auth.refreshProfile = vi.fn()
    auth.logout = vi.fn()
  })

  it('signs out and redirects to the matching portal after a successful change', async () => {
    const user = userEvent.setup()
    vi.mocked(changePassword).mockResolvedValue(undefined)

    renderProfile()
    await fillPasswordForm(user)

    expect(changePassword).toHaveBeenCalledWith('old-password-123', 'new-password-456')
    expect(auth.logout).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText(
        'Login destination: Password changed. Sign in again with your new password.',
      ),
    ).toBeInTheDocument()
  })

  it('shows the backend error and keeps the session when the current password is wrong', async () => {
    const user = userEvent.setup()
    vi.mocked(changePassword).mockRejectedValue({
      response: {
        status: 400,
        data: {
          message: 'Current password is incorrect',
          fieldErrors: { currentPassword: 'Current password is incorrect' },
        },
      },
    })

    renderProfile()
    await fillPasswordForm(user)

    const matches = await screen.findAllByText('Current password is incorrect')
    expect(matches.length).toBeGreaterThan(0)
    expect(auth.logout).not.toHaveBeenCalled()
  })
})
