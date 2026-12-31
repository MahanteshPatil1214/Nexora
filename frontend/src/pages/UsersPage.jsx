import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined'
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined'
import { listDepartments } from '../api/departments.js'
import { getApiError, getFieldErrors } from '../api/errors.js'
import { changeUserRole, createUser, listUsers, resetTechnicianPassword } from '../api/users.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'

const ROLES = ['REQUESTER', 'TECHNICIAN', 'ADMIN']
const ROLE_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'REQUESTER', label: 'Students' },
  { value: 'TECHNICIAN', label: 'Technicians' },
  { value: 'ADMIN', label: 'College Admins' },
]

export default function UsersPage() {
  const { user: currentUser, refreshProfile } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [roleTab, setRoleTab] = useState('ALL')
  const [updatingId, setUpdatingId] = useState(null)
  const [departments, setDepartments] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', departmentId: '' })
  const [creating, setCreating] = useState(false)
  const [resetTarget, setResetTarget] = useState(null)
  const [resetForm, setResetForm] = useState({ newPassword: '', confirmPassword: '' })
  const [resetErrors, setResetErrors] = useState({})
  const [resetError, setResetError] = useState('')
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    let cancelled = false
    listUsers()
      .then((data) => {
        if (!cancelled) setUsers(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load users.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    listDepartments()
      .then((data) => {
        if (!cancelled) setDepartments(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  function updateCreateField(field) {
    return (event) => setCreateForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleCreateTechnician(event) {
    event.preventDefault()
    setError('')
    setFlash('')
    if (createForm.name.trim().length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    if (createForm.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setCreating(true)
    try {
      const created = await createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: 'TECHNICIAN',
        departmentId: createForm.departmentId || null,
      })
      setUsers((current) => [...current, created])
      setFlash(`Technician login created for ${created.email}. They can sign in at /login/technician.`)
      setCreateForm({ name: '', email: '', password: '', departmentId: '' })
      setShowCreate(false)
      setRoleTab('TECHNICIAN')
    } catch (err) {
      const body = err.response?.data
      const fieldMessage = body?.fieldErrors ? Object.values(body.fieldErrors)[0] : null
      setError(fieldMessage || body?.message || 'Unable to create the technician account.')
    } finally {
      setCreating(false)
    }
  }

  const visibleUsers = useMemo(
    () => (roleTab === 'ALL' ? users : users.filter((user) => user.role === roleTab)),
    [users, roleTab],
  )

  function openResetDialog(account) {
    setResetTarget(account)
    setResetForm({ newPassword: '', confirmPassword: '' })
    setResetErrors({})
    setResetError('')
  }

  function closeResetDialog() {
    if (resetting) return
    setResetTarget(null)
    setResetForm({ newPassword: '', confirmPassword: '' })
    setResetErrors({})
    setResetError('')
  }

  function updateResetField(field) {
    return (event) => {
      setResetForm((current) => ({ ...current, [field]: event.target.value }))
      setResetErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    if (!resetTarget) return
    setResetError('')
    const errors = {}
    if (!resetForm.newPassword) {
      errors.newPassword = 'Enter a new password.'
    } else if (resetForm.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters.'
    } else if (resetForm.newPassword.length > 72) {
      errors.newPassword = 'Password must be at most 72 characters.'
    }
    if (!resetForm.confirmPassword) {
      errors.confirmPassword = 'Confirm the new password.'
    } else if (resetForm.confirmPassword !== resetForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    if (Object.keys(errors).length > 0) {
      setResetErrors(errors)
      return
    }

    setResetting(true)
    try {
      await resetTechnicianPassword(resetTarget.id, resetForm.newPassword)
      setFlash(
        `Password reset for ${resetTarget.name}. Share the new password with them securely. They can sign in at /login/technician.`,
      )
      setResetTarget(null)
      setResetForm({ newPassword: '', confirmPassword: '' })
      setResetErrors({})
    } catch (err) {
      setResetErrors(getFieldErrors(err))
      setResetError(getApiError(err, 'Unable to reset the password.'))
    } finally {
      setResetting(false)
    }
  }

  async function handleRoleChange(targetUser, newRole) {
    if (targetUser.role === newRole) return
    setError('')
    setFlash('')
    setUpdatingId(targetUser.id)
    try {
      const updated = await changeUserRole(targetUser.id, newRole)
      setUsers((current) => current.map((user) => (user.id === updated.id ? updated : user)))
      setFlash(`${updated.name} is now ${roleLabel(updated.role)}.`)
      if (updated.id === currentUser?.id) {
        refreshProfile().catch(() => {})
      }
    } catch (err) {
      setError(getApiError(err, 'Unable to change the role.'))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <Box>
      <PageHeader
        eyebrow="College office"
        title="Users"
        description="Create technician logins and manage account roles. Students register themselves."
        actions={
          <Button
            type="button"
            variant={showCreate ? 'outlined' : 'contained'}
            color={showCreate ? 'inherit' : 'primary'}
            startIcon={showCreate ? <CloseOutlinedIcon /> : <PersonAddAltOutlinedIcon />}
            onClick={() => {
              setShowCreate((open) => !open)
              setError('')
            }}
            sx={showCreate ? { borderColor: 'divider' } : undefined}
          >
            {showCreate ? 'Close form' : 'Create technician'}
          </Button>
        }
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />
      {flash && (
        <Alert severity="success" role="status" sx={{ mb: 2 }}>
          {flash}
        </Alert>
      )}

      {showCreate && (
        <Paper
          component="form"
          onSubmit={handleCreateTechnician}
          variant="outlined"
          noValidate
          sx={{ mb: 3, p: { xs: 2.5, sm: 3 } }}
        >
          <Typography variant="overline" color="text.secondary" component="h2" sx={{ display: 'block' }}>
            Create technician login
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2.25 }}>
            The technician signs in with this email and password at the Technician login page.
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
            }}
          >
            <TextField
              id="tech-name"
              name="name"
              label="Full name"
              required
              size="small"
              value={createForm.name}
              onChange={updateCreateField('name')}
              placeholder="Ravi Tech"
            />
            <TextField
              id="tech-email"
              name="email"
              type="email"
              label="Email"
              required
              size="small"
              value={createForm.email}
              onChange={updateCreateField('email')}
              placeholder="tech@college.edu"
            />
            <TextField
              id="tech-password"
              name="password"
              label="Password"
              required
              size="small"
              autoComplete="new-password"
              value={createForm.password}
              onChange={updateCreateField('password')}
              placeholder="At least 8 characters"
            />
            <FormControl size="small">
              <InputLabel id="tech-department-label">Department (optional)</InputLabel>
              <Select
                labelId="tech-department-label"
                id="tech-department"
                name="departmentId"
                label="Department (optional)"
                value={createForm.departmentId}
                onChange={updateCreateField('departmentId')}
              >
                <MenuItem value="">
                  <em>No department</em>
                </MenuItem>
                {departments.map((department) => (
                  <MenuItem key={department.id} value={String(department.id)}>
                    {department.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ mt: 2.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
            <Button type="submit" variant="contained" disabled={creating}>
              {creating ? 'Creating...' : 'Create technician account'}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Share the email and password with the technician after creating the account.
            </Typography>
          </Box>
        </Paper>
      )}

      <Tabs
        value={roleTab}
        onChange={(_event, value) => setRoleTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        {ROLE_TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} />
        ))}
      </Tabs>

      {loading ? (
        <LoadingState label="Loading users..." />
      ) : visibleUsers.length === 0 ? (
        <EmptyState title="No users in this role" description="Try another role tab." />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ minWidth: 940 }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell>Role</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleUsers.map((account) => {
                const isSelf = account.id === currentUser?.id
                const updating = updatingId === account.id
                return (
                  <TableRow key={account.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {account.name}
                        </Typography>
                        {isSelf && (
                          <Chip
                            size="small"
                            label="You"
                            sx={{ height: 19, bgcolor: '#E6F0EC', color: 'primary.main', fontSize: '0.64rem' }}
                          />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>{account.email}</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>
                      {account.departmentName || (
                        <Box component="span" sx={{ color: 'text.disabled' }}>
                          —
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={account.active ? 'Active' : 'Inactive'}
                        sx={
                          account.active
                            ? { bgcolor: '#E6F2EA', color: '#23603F' }
                            : { bgcolor: '#ECEAE4', color: '#5D6A64' }
                        }
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {formatDate(account.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={account.role}
                        disabled={isSelf || updating}
                        title={isSelf ? 'You cannot change your own role' : undefined}
                        onChange={(event) => handleRoleChange(account, event.target.value)}
                        inputProps={{ 'aria-label': `Role for ${account.name}` }}
                        sx={{ minWidth: 150, fontSize: '0.82rem' }}
                      >
                        {ROLES.map((role) => (
                          <MenuItem key={role} value={role}>
                            {roleLabel(role)}
                          </MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell align="right">
                      {account.role === 'TECHNICIAN' ? (
                        <Button
                          type="button"
                          size="small"
                          variant="outlined"
                          color="inherit"
                          onClick={() => openResetDialog(account)}
                          sx={{ borderColor: 'divider', whiteSpace: 'nowrap' }}
                        >
                          Reset password
                        </Button>
                      ) : (
                        <Typography variant="body2" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <Box sx={{ px: 2, py: 1.25, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">
              Showing {visibleUsers.length} of {users.length} users
            </Typography>
          </Box>
        </TableContainer>
      )}

      <Dialog
        open={Boolean(resetTarget)}
        onClose={closeResetDialog}
        fullWidth
        maxWidth="xs"
        aria-labelledby="reset-password-title"
      >
        <Box component="form" onSubmit={handleResetPassword} noValidate>
          <DialogTitle id="reset-password-title" sx={{ pb: 1 }}>
            Reset technician password
          </DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ fontSize: '0.9rem', mb: 2 }}>
              Set a new password for{' '}
              <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {resetTarget?.name}
              </Box>{' '}
              ({resetTarget?.email}). Share it with them securely; their old password will stop working.
            </DialogContentText>
            {resetError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {resetError}
              </Alert>
            )}
            <Box sx={{ display: 'grid', gap: 2, pt: 0.5 }}>
              <TextField
                id="reset-new-password"
                label="New password"
                type="password"
                autoComplete="new-password"
                autoFocus
                value={resetForm.newPassword}
                onChange={updateResetField('newPassword')}
                slotProps={{ htmlInput: { maxLength: 72 } }}
                fullWidth
                error={Boolean(resetErrors.newPassword)}
                helperText={resetErrors.newPassword || '8 to 72 characters.'}
              />
              <TextField
                id="reset-confirm-password"
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                value={resetForm.confirmPassword}
                onChange={updateResetField('confirmPassword')}
                slotProps={{ htmlInput: { maxLength: 72 } }}
                fullWidth
                error={Boolean(resetErrors.confirmPassword)}
                helperText={resetErrors.confirmPassword}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button type="button" variant="outlined" color="inherit" onClick={closeResetDialog} disabled={resetting} sx={{ borderColor: 'divider' }}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={resetting}>
              {resetting ? 'Resetting...' : 'Reset password'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  )
}
