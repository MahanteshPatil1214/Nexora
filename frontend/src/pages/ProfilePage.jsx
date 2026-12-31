import { useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined'
import { useNavigate } from 'react-router-dom'
import { changePassword } from '../api/auth.js'
import { getApiError, getFieldErrors } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'

function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

const ROLE_HINTS = {
  REQUESTER: 'As a student you can submit new campus requests, follow their progress and confirm when a fix works.',
  TECHNICIAN: 'As a technician you can work on requests assigned to you and update their status.',
  ADMIN: 'As a college admin you can assign technicians, manage users and reference data, and view institute reports.',
}

function DetailRow({ label, children }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 3,
        py: 1.4,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Typography variant="body2" color="text.secondary" component="dt">
        {label}
      </Typography>
      <Typography
        variant="body2"
        component="dd"
        sx={{ m: 0, fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}
      >
        {children}
      </Typography>
    </Box>
  )
}

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

const LOGIN_PATH_BY_ROLE = {
  REQUESTER: '/login/student',
  TECHNICIAN: '/login/technician',
  ADMIN: '/login/admin',
}

export default function ProfilePage() {
  const { user, refreshProfile, logout } = useAuth()
  const navigate = useNavigate()
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM)
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordError, setPasswordError] = useState('')
  const [passwordFlash, setPasswordFlash] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  async function handleRefresh() {
    setError('')
    setFlash('')
    setRefreshing(true)
    try {
      await refreshProfile()
      setFlash('Profile refreshed.')
    } catch (err) {
      setError(getApiError(err, 'Unable to refresh your profile.'))
    } finally {
      setRefreshing(false)
    }
  }

  function updatePasswordField(field) {
    return (event) => {
      setPasswordForm((current) => ({ ...current, [field]: event.target.value }))
      setPasswordErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  function validatePasswordForm() {
    const errors = {}
    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Enter your current password.'
    }
    if (!passwordForm.newPassword) {
      errors.newPassword = 'Enter a new password.'
    } else if (passwordForm.newPassword.length < 8) {
      errors.newPassword = 'New password must be at least 8 characters.'
    } else if (passwordForm.newPassword.length > 72) {
      errors.newPassword = 'New password must be at most 72 characters.'
    } else if (passwordForm.newPassword === passwordForm.currentPassword) {
      errors.newPassword = 'New password must be different from your current password.'
    }
    if (!passwordForm.confirmPassword) {
      errors.confirmPassword = 'Confirm your new password.'
    } else if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    return errors
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordFlash('')
    const clientErrors = validatePasswordForm()
    if (Object.keys(clientErrors).length > 0) {
      setPasswordErrors(clientErrors)
      return
    }

    setChangingPassword(true)
    try {
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword)
      setPasswordForm(EMPTY_PASSWORD_FORM)
      setPasswordErrors({})
      // The backend revokes every access and refresh token on password
      // change, so clear the local session and send the user to sign in again.
      const loginPath = LOGIN_PATH_BY_ROLE[user.role] || '/login'
      logout()
      navigate(loginPath, {
        replace: true,
        state: { message: 'Password changed. Sign in again with your new password.' },
      })
    } catch (err) {
      setPasswordErrors(getFieldErrors(err))
      setPasswordError(getApiError(err, 'Unable to change your password.'))
    } finally {
      setChangingPassword(false)
    }
  }

  if (!user) return null

  return (
    <Box sx={{ maxWidth: 780 }}>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your Nexora account details and password."
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />
      {flash && (
        <Alert severity="success" role="status" sx={{ mb: 2 }}>
          {flash}
        </Alert>
      )}

      <Paper component="section" variant="outlined" sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
          <Avatar
            sx={{
              width: 60,
              height: 60,
              fontSize: '1.2rem',
              fontWeight: 600,
              bgcolor: '#E6F0EC',
              color: 'primary.main',
            }}
          >
            {initials(user.name)}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h2" sx={{ fontSize: '1.2rem' }} noWrap>
              {user.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {user.email}
            </Typography>
          </Box>
          <Chip
            label={roleLabel(user.role)}
            sx={{ bgcolor: '#E6F0EC', color: 'primary.main' }}
          />
        </Box>

        <Box
          sx={{
            mt: 2.5,
            px: 2,
            py: 1.5,
            borderRadius: 1.5,
            bgcolor: '#FAF8F3',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {ROLE_HINTS[user.role]}
          </Typography>
        </Box>

        <Divider sx={{ my: 2.5 }} />

        <Box component="dl" sx={{ m: 0 }}>
          <DetailRow label="Full name">{user.name}</DetailRow>
          <DetailRow label="Email">{user.email}</DetailRow>
          <DetailRow label="Role">{roleLabel(user.role)}</DetailRow>
          <DetailRow label="Department">
            {user.departmentName || (
              <Box component="span" sx={{ color: 'text.disabled', fontWeight: 400 }}>
                Not assigned
              </Box>
            )}
          </DetailRow>
          <DetailRow label="Account status">
            <Chip
              size="small"
              label={user.active ? 'Active' : 'Inactive'}
              sx={
                user.active
                  ? { bgcolor: '#E6F2EA', color: '#23603F' }
                  : { bgcolor: '#ECEAE4', color: '#5D6A64' }
              }
            />
          </DetailRow>
          <DetailRow label="Member since">{formatDate(user.createdAt)}</DetailRow>
        </Box>

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="button"
            variant="outlined"
            color="inherit"
            startIcon={<RefreshOutlinedIcon />}
            onClick={handleRefresh}
            disabled={refreshing}
            sx={{ borderColor: 'divider' }}
          >
            {refreshing ? 'Refreshing...' : 'Refresh profile'}
          </Button>
        </Box>
      </Paper>

      <Paper
        component="form"
        onSubmit={handleChangePassword}
        variant="outlined"
        noValidate
        sx={{ mt: 3, p: { xs: 2.5, sm: 3.5 } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 0.5 }}>
          <LockOutlinedIcon sx={{ fontSize: 20, color: 'primary.main' }} />
          <Typography variant="h2" sx={{ fontSize: '1.05rem' }}>
            Change password
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Use at least 8 characters. For your security, changing your password signs you out on all devices.
        </Typography>

        {passwordError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {passwordError}
          </Alert>
        )}
        {passwordFlash && (
          <Alert severity="success" role="status" sx={{ mb: 2 }}>
            {passwordFlash}
          </Alert>
        )}

        <Box sx={{ display: 'grid', gap: 2 }}>
          <TextField
            id="current-password"
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={passwordForm.currentPassword}
            onChange={updatePasswordField('currentPassword')}
            fullWidth
            error={Boolean(passwordErrors.currentPassword)}
            helperText={passwordErrors.currentPassword}
          />
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            }}
          >
            <TextField
              id="new-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={updatePasswordField('newPassword')}
              slotProps={{ htmlInput: { maxLength: 72 } }}
              fullWidth
              error={Boolean(passwordErrors.newPassword)}
              helperText={passwordErrors.newPassword || '8 to 72 characters.'}
            />
            <TextField
              id="confirm-password"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={updatePasswordField('confirmPassword')}
              slotProps={{ htmlInput: { maxLength: 72 } }}
              fullWidth
              error={Boolean(passwordErrors.confirmPassword)}
              helperText={passwordErrors.confirmPassword}
            />
          </Box>
        </Box>

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={changingPassword}>
            {changingPassword ? 'Changing password...' : 'Change password'}
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
