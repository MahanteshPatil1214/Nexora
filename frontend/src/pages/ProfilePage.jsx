import { useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Typography,
} from '@mui/material'
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined'
import { getApiError } from '../api/errors.js'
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

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth()
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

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

  if (!user) return null

  return (
    <Box sx={{ maxWidth: 720 }}>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your Nexora account details."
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
    </Box>
  )
}
