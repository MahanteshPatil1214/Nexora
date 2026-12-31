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
    key: 'active',
    label: 'Active work',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    accent: 'bg-amber-50 text-amber-600',
  },
  {
    key: 'ASSIGNED',
    label: 'Assigned',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'IN_PROGRESS',
    label: 'In progress',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    accent: 'bg-sky-50 text-sky-600',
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

export default function TechnicianDashboardPage() {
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
    if (key === 'active') {
      return (
        (dashboard.byStatus?.ASSIGNED ?? 0) +
        (dashboard.byStatus?.IN_PROGRESS ?? 0) +
        (dashboard.byStatus?.REOPENED ?? 0)
      )
    }
    return dashboard.byStatus?.[key] ?? 0
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Technician Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user?.name}. See your assigned work and update progress.
          </p>
        </div>
        <Link
          to="/tasks"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          My tasks
        </Link>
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

          <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Recent assignments
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Requests assigned to you. Open a task to update its status.
                </p>
              </div>
              <Link to="/tasks" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                View all tasks
              </Link>
            </div>
            <RecentRequests
              requests={dashboard?.recentRequests}
              emptyTitle="No assignments yet"
              emptyDescription="Requests assigned to you by the college admin will appear here."
            />
          </section>
        </>
      )}
    </div>
  )
}
