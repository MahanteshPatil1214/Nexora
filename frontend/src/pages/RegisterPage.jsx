import { useState } from 'react'
import { Alert, Box, Button, Link as MuiLink, TextField, Typography } from '@mui/material'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, isAuthenticated } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (form.name.trim().length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await register(form.name.trim(), form.email.trim(), form.password)
      navigate('/', { replace: true })
    } catch (err) {
      const body = err.response?.data
      const fieldMessage = body?.fieldErrors ? Object.values(body.fieldErrors)[0] : null
      setError(fieldMessage || body?.message || 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <AuthShell
      title="Create a student account"
      subtitle="Use this form to report issues around campus. Technician and admin accounts are issued by the college office."
      footer={
        <>
          Already registered?{' '}
          <MuiLink component={Link} to="/login/student" underline="hover" variant="body2">
            Student sign in
          </MuiLink>
        </>
      }
    >
      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          id="name"
          name="name"
          label="Full name"
          autoComplete="name"
          required
          fullWidth
          value={form.name}
          onChange={updateField('name')}
          placeholder="Asha Patil"
        />

        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          fullWidth
          value={form.email}
          onChange={updateField('email')}
          placeholder="you@college.edu"
        />

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField
            id="password"
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            fullWidth
            value={form.password}
            onChange={updateField('password')}
            placeholder="8+ characters"
            helperText="At least 8 characters."
          />
          <TextField
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            fullWidth
            value={form.confirmPassword}
            onChange={updateField('confirmPassword')}
            placeholder="Repeat password"
          />
        </Box>

        <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} sx={{ mt: 0.5, py: 1.1 }}>
          {submitting ? 'Creating account...' : 'Create student account'}
        </Button>

        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          <MuiLink component={Link} to="/login" underline="hover" color="text.secondary" sx={{ fontWeight: 500 }}>
            ← Back to all sign-in options
          </MuiLink>
        </Typography>
      </Box>
    </AuthShell>
  )
}
