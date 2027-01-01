import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import theme from '../theme.js'
import AuditLogPage from './AuditLogPage.jsx'
import { listAuditLogs } from '../api/audit.js'

vi.mock('../api/audit.js', () => ({
  listAuditLogs: vi.fn(),
}))

function entry(overrides = {}) {
  return {
    id: 1,
    actorUserId: 1,
    actorEmail: 'admin@example.com',
    action: 'LOGIN_SUCCESS',
    entityType: 'USER',
    entityId: '1',
    summary: 'Signed in as ADMIN',
    details: null,
    ipAddress: '203.0.113.5',
    userAgent: 'test-agent',
    createdAt: '2026-01-01T10:00:00',
    ...overrides,
  }
}

function pageOf(content, overrides = {}) {
  return {
    content,
    page: 0,
    size: 25,
    totalElements: content.length,
    totalPages: 1,
    first: true,
    last: true,
    ...overrides,
  }
}

function renderPage() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/audit-logs']}>
        <AuditLogPage />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('AuditLogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and renders audit entries', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue(
      pageOf([
        entry(),
        entry({
          id: 2,
          actorEmail: 'student@example.com',
          action: 'LOGIN_FAILED',
          entityType: 'USER',
          entityId: '2',
          summary: 'Failed sign-in attempt',
          details: 'Invalid credentials',
          ipAddress: '203.0.113.9',
        }),
      ]),
    )

    renderPage()

    expect(await screen.findByText('LOGIN_SUCCESS')).toBeInTheDocument()
    expect(screen.getByText('Signed in as ADMIN')).toBeInTheDocument()
    expect(screen.getByText('LOGIN_FAILED')).toBeInTheDocument()
    expect(screen.getByText('student@example.com')).toBeInTheDocument()
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
    expect(screen.getByText('2 entries · page 1 of 1')).toBeInTheDocument()
    expect(listAuditLogs).toHaveBeenCalledWith({ page: 0, size: 25, action: '', actor: '' })
  })

  it('applies and clears filters through the URL search params', async () => {
    const user = userEvent.setup()
    vi.mocked(listAuditLogs).mockResolvedValue(pageOf([]))

    renderPage()
    expect(await screen.findByText('No audit entries found')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Action'), ' login_failed ')
    await user.type(screen.getByLabelText('Actor email'), ' admin@example.com ')
    await user.click(screen.getByRole('button', { name: 'Filter' }))

    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({
        page: 0,
        size: 25,
        action: 'LOGIN_FAILED',
        actor: 'admin@example.com',
      }),
    )
    expect(screen.getByText('Try a different action or actor filter.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear' }))

    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({
        page: 0,
        size: 25,
        action: '',
        actor: '',
      }),
    )
  })

  it('requests the next page and disables navigation at the edges', async () => {
    const user = userEvent.setup()
    vi.mocked(listAuditLogs).mockImplementation(async ({ page }) =>
      pageOf([entry({ id: page + 1, summary: `Page ${page + 1} entry` })], {
        page,
        totalElements: 60,
        totalPages: 3,
        first: page === 0,
        last: page === 2,
      }),
    )

    renderPage()
    expect(await screen.findByText('Page 1 entry')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    await waitFor(() =>
      expect(listAuditLogs).toHaveBeenLastCalledWith({ page: 1, size: 25, action: '', actor: '' }),
    )
    expect(await screen.findByText('Page 2 entry')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled()
  })

  it('shows the API error message when loading fails', async () => {
    vi.mocked(listAuditLogs).mockRejectedValue({
      response: { status: 403, data: { message: 'Access is denied' } },
    })

    renderPage()

    expect(await screen.findByText('Access is denied')).toBeInTheDocument()
  })
})
