import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import theme from '../theme.js'
import DemoLoginPanel from './DemoLoginPanel.jsx'
import { getDemoInfo } from '../api/demo.js'

const auth = vi.hoisted(() => ({
  demoLogin: vi.fn(),
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth,
}))

vi.mock('../api/demo.js', () => ({
  getDemoInfo: vi.fn(),
}))

function renderPanel(props = {}) {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<DemoLoginPanel {...props} />} />
          <Route path="/dashboard" element={<div>Dashboard screen</div>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('DemoLoginPanel', () => {
  beforeEach(() => {
    auth.demoLogin = vi.fn()
    vi.mocked(getDemoInfo).mockReset()
  })

  it('renders nothing when demo mode is disabled', async () => {
    vi.mocked(getDemoInfo).mockResolvedValue({ enabled: false, accounts: [] })

    renderPanel()

    await waitFor(() => expect(getDemoInfo).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('region', { name: 'Demo mode' })).not.toBeInTheDocument()
  })

  it('renders one button per account and signs in with one click', async () => {
    const user = userEvent.setup()
    vi.mocked(getDemoInfo).mockResolvedValue({
      enabled: true,
      accounts: [
        {
          role: 'REQUESTER',
          label: 'Student',
          name: 'Priya Sharma',
          email: 'priya.sharma@nexora.local',
          portal: 'student',
        },
        {
          role: 'TECHNICIAN',
          label: 'Technician',
          name: 'Rohan Kulkarni',
          email: 'rohan.kulkarni@nexora.local',
          portal: 'technician',
        },
        {
          role: 'ADMIN',
          label: 'College Admin',
          name: 'Demo College Admin',
          email: 'demo.admin@nexora.local',
          portal: 'admin',
        },
      ],
    })
    auth.demoLogin.mockResolvedValue({ role: 'REQUESTER' })

    renderPanel()

    expect(await screen.findByRole('button', { name: 'Try as Student' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try as Technician' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try as College Admin' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try as Student' }))

    expect(auth.demoLogin).toHaveBeenCalledWith('REQUESTER')
    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument()
  })

  it('shows only the matching role on a role sign-in page', async () => {
    vi.mocked(getDemoInfo).mockResolvedValue({
      enabled: true,
      accounts: [
        { role: 'REQUESTER', label: 'Student', name: 'Priya Sharma', email: 'priya.sharma@nexora.local', portal: 'student' },
        { role: 'ADMIN', label: 'College Admin', name: 'Demo College Admin', email: 'demo.admin@nexora.local', portal: 'admin' },
      ],
    })

    renderPanel({ onlyRole: 'ADMIN' })

    expect(await screen.findByRole('button', { name: 'Try as College Admin' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try as Student' })).not.toBeInTheDocument()
  })

  it('displays the API error when demo login fails', async () => {
    const user = userEvent.setup()
    vi.mocked(getDemoInfo).mockResolvedValue({
      enabled: true,
      accounts: [
        { role: 'REQUESTER', label: 'Student', name: 'Priya Sharma', email: 'priya.sharma@nexora.local', portal: 'student' },
      ],
    })
    auth.demoLogin.mockRejectedValue({
      response: { data: { message: 'Demo account is not available.' } },
    })

    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'Try as Student' }))

    expect(await screen.findByText('Demo account is not available.')).toBeInTheDocument()
  })
})
