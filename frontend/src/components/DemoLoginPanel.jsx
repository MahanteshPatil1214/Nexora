import { useEffect, useState } from 'react'
import { Alert, Box, ButtonBase, CircularProgress, Typography } from '@mui/material'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { useNavigate } from 'react-router-dom'
import { getDemoInfo } from '../api/demo.js'
import { useAuth } from '../context/AuthContext.jsx'

const ROLE_ICONS = {
  REQUESTER: SchoolOutlinedIcon,
  TECHNICIAN: BuildOutlinedIcon,
  ADMIN: AdminPanelSettingsOutlinedIcon,
}

const ROLE_TONES = {
  REQUESTER: { bg: '#E6F0EC', fg: '#1F5C4A', border: '#C6DDD3' },
  TECHNICIAN: { bg: '#F8EBE2', fg: '#9A4E29', border: '#EAD0BE' },
  ADMIN: { bg: '#EAF0F3', fg: '#2D5C70', border: '#CBDCE4' },
}

/**
 * Shows one-click demo role buttons when the backend reports demo mode is
 * enabled. Renders nothing in normal deployments.
 */
export default function DemoLoginPanel({ onlyRole = null }) {
  const { demoLogin } = useAuth()
  const navigate = useNavigate()
  const [info, setInfo] = useState(null)
  const [busyRole, setBusyRole] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getDemoInfo()
      .then((data) => {
        if (!cancelled) setInfo(data)
      })
      .catch(() => {
        if (!cancelled) setInfo({ enabled: false, accounts: [] })
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!info?.enabled) {
    return null
  }

  const accounts = onlyRole
    ? info.accounts.filter((account) => account.role === onlyRole)
    : info.accounts

  if (accounts.length === 0) {
    return null
  }

  async function handleDemoLogin(account) {
    setError('')
    setBusyRole(account.role)
    try {
      await demoLogin(account.role)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to start the demo session. Please try again.')
    } finally {
      setBusyRole(null)
    }
  }

  return (
    <Box
      role="region"
      aria-label="Demo mode"
      sx={{
        mt: 2.5,
        p: 1.75,
        borderRadius: 1.5,
        border: '1px solid #E4DED2',
        bgcolor: '#FAF8F3',
      }}
    >
      <Box sx={{ mb: 1.25 }}>
        <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.3 }}>
          Demo mode
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
          Sample campus data is loaded. Jump straight in with one click.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 1.25 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 1 }}>
        {accounts.map((account) => {
          const Icon = ROLE_ICONS[account.role] || SchoolOutlinedIcon
          const tone = ROLE_TONES[account.role] || ROLE_TONES.REQUESTER
          const busy = busyRole === account.role
          return (
            <ButtonBase
              key={account.role}
              onClick={() => handleDemoLogin(account)}
              disabled={busyRole !== null}
              aria-label={`Try as ${account.label}`}
              sx={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                justifyContent: 'flex-start',
                textAlign: 'left',
                px: 1.5,
                py: 1.25,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: tone.border,
                bgcolor: '#FFFFFF',
                '&:hover': { bgcolor: tone.bg },
                '&.Mui-disabled': { opacity: 0.65 },
              }}
            >
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 1.25,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: tone.bg,
                  color: tone.fg,
                  flexShrink: 0,
                }}
              >
                {busy ? <CircularProgress size={16} /> : <Icon sx={{ fontSize: 18 }} />}
              </Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontWeight: 600, fontSize: '0.82rem', lineHeight: 1.3 }}>
                  Try as {account.label}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {account.name} · {account.email}
                </Typography>
              </Box>
              <ArrowForwardIcon sx={{ fontSize: 16, color: '#A39C8E', flexShrink: 0 }} />
            </ButtonBase>
          )
        })}
      </Box>
    </Box>
  )
}
