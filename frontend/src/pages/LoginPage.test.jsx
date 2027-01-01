import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import theme from '../theme.js'
import LoginPage from './LoginPage.jsx'

const auth = vi.hoisted(() => ({
  login: vi.fn(),
  isAuthenticated: false,
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth,
}))

vi.mock('../api/demo.js', () => ({
  getDemoInfo: vi.fn().mockResolvedValue({ enabled: false, accounts: [] }),
  demoLoginRequest: vi.fn(),
}))

function renderLogin({ state } = {}) {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[{ pathname: '/login/student', state }]}>
        <LoginPage portal="student" />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    auth.isAuthenticated = false
    auth.login = vi.fn()
  })

  it('shows a notice passed after password change', () => {
    renderLogin({ state: { message: 'Password changed. Sign in again with your new password.' } })

    expect(screen.getByText('Password changed. Sign in again with your new password.')).toBeInTheDocument()
  })

  it('submits the portal role and displays 429 lockout messages from the API', async () => {
    const user = userEvent.setup()
    auth.login.mockRejectedValue({
      response: {
        status: 429,
        data: { message: 'Too many failed sign-in attempts. Please try again in 15 minutes.' },
      },
    })
    renderLogin()

    await user.type(screen.getByLabelText(/Email/), 'student@example.com')
    await user.type(screen.getByLabelText(/Password/), 'test-password')
    await user.click(screen.getByRole('button', { name: 'Sign in as Student' }))

    expect(auth.login).toHaveBeenCalledWith('student@example.com', 'test-password', 'REQUESTER')
    expect(
      await screen.findByText('Too many failed sign-in attempts. Please try again in 15 minutes.'),
    ).toBeInTheDocument()
  })
})
