import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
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
import { getApiError } from '../api/errors.js'
import { changeUserRole, createUser, listUsers } from '../api/users.js'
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
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell>Role</TableCell>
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
    </Box>
  )
}
