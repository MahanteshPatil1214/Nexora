import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getApiError } from '../api/errors.js'
import { getReportSummary } from '../api/reports.js'

const SUMMARY_CARDS = [
  {
    key: 'total',
    label: 'Total requests',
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
    label: 'In Progress',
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

function SummaryCard({ label, value, icon, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getReportSummary()
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load the dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function valueFor(key) {
    if (!summary) return 0
    if (key === 'total') return summary.total
    return summary.byStatus?.[key] ?? 0
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            A snapshot of every request across the organisation.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/requests"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View all requests
          </Link>
          <Link
            to="/reports"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Reports
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading dashboard...
        </div>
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

          {summary && (
            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    Requests by Category
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Which kinds of issues come up most often.
                  </p>
                </div>
              </div>

              {summary.byCategory?.length ? (
                <div className="mt-4" style={{ height: Math.max(260, summary.byCategory.length * 44 + 40) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.byCategory}
                      layout="vertical"
                      margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="categoryName"
                        width={140}
                        tick={{ fontSize: 12, fill: '#334155' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f1f5f9' }}
                        formatter={(value, _name, item) => [
                          `${value} request${value === 1 ? '' : 's'}`,
                          item?.payload?.departmentName
                            ? `${item.payload.categoryName} (${item.payload.departmentName})`
                            : item?.payload?.categoryName || 'Requests',
                        ]}
                      />
                      <Bar dataKey="count" fill="#4f46e5" radius={[0, 6, 6, 0]} barSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-6 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No requests have been submitted yet, so there is nothing to chart.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}
