import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from './AuthContext.jsx'
import {
  loginRequest,
  logoutRequest,
  meRequest,
} from '../api/auth.js'
import { demoLoginRequest } from '../api/demo.js'
import { REFRESH_TOKEN_KEY, TOKEN_KEY, USER_KEY } from '../api/client.js'

vi.mock('../api/auth.js', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  meRequest: vi.fn(),
  refreshRequest: vi.fn(),
}))

vi.mock('../api/demo.js', () => ({
  demoLoginRequest: vi.fn(),
}))

function Consumer() {
  const { user, token, isAuthenticated, initializing, login, demoLogin, logout } = useAuth()
  return (
    <div>
      <span data-testid="initializing">{String(initializing)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="user">{user?.email ?? 'none'}</span>
      <span data-testid="token">{token ?? 'none'}</span>
      <button type="button" onClick={() => login('a@example.com', 'test-password', 'REQUESTER')}>
        Log in
      </button>
      <button type="button" onClick={() => demoLogin('ADMIN')}>
        Demo log in
      </button>
      <button type="button" onClick={() => logout()}>
        Log out
      </button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('stores the session on login and revokes the refresh token on logout', async () => {
    const user = userEvent.setup()
    vi.mocked(loginRequest).mockResolvedValue({
      token: 'access-1',
      refreshToken: 'refresh-1',
      user: { email: 'a@example.com', role: 'REQUESTER' },
    })
    vi.mocked(logoutRequest).mockResolvedValue(undefined)

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    expect(screen.getByTestId('initializing')).toHaveTextContent('false')
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false')

    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => expect(screen.getByTestId('authenticated')).toHaveTextContent('true'))
    expect(screen.getByTestId('token')).toHaveTextContent('access-1')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('access-1')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-1')
    expect(loginRequest).toHaveBeenCalledWith('a@example.com', 'test-password', 'REQUESTER')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    expect(screen.getByTestId('user')).toHaveTextContent('none')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
    expect(logoutRequest).toHaveBeenCalledWith('refresh-1')
  })

  it('validates the stored token on load and refreshes the profile', async () => {
    localStorage.setItem(TOKEN_KEY, 'stored-token')
    localStorage.setItem(REFRESH_TOKEN_KEY, 'stored-refresh')
    localStorage.setItem(USER_KEY, JSON.stringify({ email: 'old@example.com', role: 'REQUESTER' }))
    vi.mocked(meRequest).mockResolvedValue({ email: 'new@example.com', role: 'ADMIN' })

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('initializing')).toHaveTextContent('false'))
    expect(screen.getByTestId('user')).toHaveTextContent('new@example.com')
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
    expect(JSON.parse(localStorage.getItem(USER_KEY)).role).toBe('ADMIN')
    expect(meRequest).toHaveBeenCalledTimes(1)
  })

  it('clears an invalid stored session when /auth/me fails', async () => {
    localStorage.setItem(TOKEN_KEY, 'stale-token')
    localStorage.setItem(REFRESH_TOKEN_KEY, 'stale-refresh')
    localStorage.setItem(USER_KEY, JSON.stringify({ email: 'a@example.com', role: 'REQUESTER' }))
    vi.mocked(meRequest).mockRejectedValue(new Error('Unauthorized'))

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('initializing')).toHaveTextContent('false'))
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('stores the session from a one-click demo login', async () => {
    const user = userEvent.setup()
    vi.mocked(demoLoginRequest).mockResolvedValue({
      token: 'demo-access',
      refreshToken: 'demo-refresh',
      user: { email: 'demo.admin@nexora.local', role: 'ADMIN' },
    })

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Demo log in' }))

    await waitFor(() => expect(screen.getByTestId('authenticated')).toHaveTextContent('true'))
    expect(demoLoginRequest).toHaveBeenCalledWith('ADMIN')
    expect(screen.getByTestId('user')).toHaveTextContent('demo.admin@nexora.local')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('demo-access')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('demo-refresh')
  })

  it('updates React state when the axios interceptor rotates tokens', () => {
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    act(() => {
      window.dispatchEvent(
        new CustomEvent('nexora:session-refreshed', {
          detail: { token: 'rotated-token', user: { email: 'rotated@example.com', role: 'TECHNICIAN' } },
        }),
      )
    })

    expect(screen.getByTestId('token')).toHaveTextContent('rotated-token')
    expect(screen.getByTestId('user')).toHaveTextContent('rotated@example.com')
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
  })
})
