import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const PORTALS = {
  student: {
    role: 'REQUESTER',
    label: 'Student',
    title: 'Student sign in',
    subtitle: 'Sign in to raise campus requests and follow their progress.',
    badge: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    button: 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-200',
    icon: 'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.42A12 12 0 0112 21a12 12 0 01-6.16-10.42L12 14z',
  },
  technician: {
    role: 'TECHNICIAN',
    label: 'Technician',
    title: 'Technician sign in',
    subtitle: 'Sign in to view requests assigned to you and update their status.',
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
    button: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-200',
    icon: 'M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75 3.75 2.25 7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z',
  },
  admin: {
    role: 'ADMIN',
    label: 'College Admin',
    title: 'College Admin sign in',
    subtitle: 'Sign in to assign technicians, manage users and review reports.',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    button: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-200',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  },
}

export default function LoginPage({ portal = 'student' }) {
  const config = PORTALS[portal] || PORTALS.student
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password, config.role)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const isStudent = portal === 'student'

  return (
    <AuthShell
      title={config.title}
      subtitle={config.subtitle}
      footer={
        isStudent ? (
          <>
            New student?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create a student account
            </Link>
          </>
        ) : portal === 'admin' ? (
          <span>
            Use the college admin email and password configured in{' '}
            <code className="font-mono text-xs text-slate-700">ADMIN_EMAIL</code> and{' '}
            <code className="font-mono text-xs text-slate-700">ADMIN_PASSWORD</code>.
          </span>
        ) : (
          <span>
            Technician accounts are created by your college admin under Users.
          </span>
        )
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${config.badge}`}>
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d={config.icon} />
          </svg>
          <div>
            <p className="text-sm font-semibold">Signing in as {config.label}</p>
            <p className="text-xs opacity-80">Accounts from other roles cannot sign in here.</p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            placeholder="Enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${config.button}`}
        >
          {submitting ? 'Signing in...' : `Sign in as ${config.label}`}
        </button>

        <p className="text-center text-sm text-slate-500">
          <Link to="/login" className="font-medium text-slate-600 hover:text-slate-900">
            Back to all sign-in options
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
