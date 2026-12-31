import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard } from '../api/dashboard.js'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import RecentRequests from '../components/RecentRequests.jsx'
import { LoadingState } from '../components/StateViews.jsx'
import SummaryCard from '../components/SummaryCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const SUMMARY_CARDS = [
  {
    key: 'total',
    label: 'My requests',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'OPEN',
    label: 'Open',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    accent: 'bg-sky-50 text-sky-600',
  },
  {
    key: 'IN_PROGRESS',
    label: 'In progress',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    accent: 'bg-amber-50 text-amber-600',
  },
  {
    key: 'RESOLVED',
    label: 'Resolved',
    icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    accent: 'bg-emerald-50 text-emerald-600',
  },
  {
    key: 'CLOSED',
    label: 'Closed',
    icon: 'M5 13l4 4L19 7',
    accent: 'bg-slate-100 text-slate-600',
  },
]

export default function RequesterDashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getDashboard()
      .then((data) => {
        if (!cancelled) setDashboard(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load your dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function valueFor(key) {
    if (!dashboard) return 0
    if (key === 'total') return dashboard.total
    return dashboard.byStatus?.[key] ?? 0
  }

  const awaitingConfirmation = dashboard?.byStatus?.RESOLVED ?? 0

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user?.name}. Track your campus requests and confirm when they are fixed.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/requests"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            My requests
          </Link>
          <Link
            to="/requests/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + New Request
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} className="mb-4" />

      {loading ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {SUMMARY_CARDS.map((card) => (
              <SummaryCard
                key={card.key}
                label={card.label}
                value={valueFor(card.key)}
                icon={card.icon}
                accent={card.accent}
              />
            ))}
          </div>

          {awaitingConfirmation > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <p>
                You have <span className="font-semibold">{awaitingConfirmation}</span>{' '}
                resolved request{awaitingConfirmation === 1 ? '' : 's'} waiting for your confirmation.
              </p>
              <Link
                to="/requests?status=RESOLVED"
                className="font-semibold text-emerald-900 underline hover:text-emerald-700"
              >
                Review resolved requests
              </Link>
            </div>
          )}

          <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Recent requests
                </h2>
                <p className="mt-1 text-sm text-slate-600">Your latest submitted issues.</p>
              </div>
              <Link to="/requests" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                View all
              </Link>
            </div>
            <RecentRequests
              requests={dashboard?.recentRequests}
              emptyTitle="No requests yet"
              emptyDescription="Submit your first campus request and it will appear here."
            />
          </section>
        </>
      )}
    </div>
  )
}
