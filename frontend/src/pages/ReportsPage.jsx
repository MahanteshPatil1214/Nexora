import { useEffect, useState } from 'react'
import { getApiError } from '../api/errors.js'
import { getRecurringReport, getWorkloadReport } from '../api/reports.js'
import { LoadingState } from '../components/StateViews.jsx'

export default function ReportsPage() {
  const [workload, setWorkload] = useState([])
  const [recurring, setRecurring] = useState([])
  const [minCount, setMinCount] = useState(2)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([getWorkloadReport(), getRecurringReport(minCount)])
      .then(([workloadData, recurringData]) => {
        if (cancelled) return
        setWorkload(workloadData)
        setRecurring(recurringData)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load reports.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [minCount])

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Technician workload and repeating issues surfaced from all requests.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Technician Workload
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Active work includes assigned, in progress and reopened requests.
          </p>
        </div>

        {loading ? (
          <div className="p-4">
            <LoadingState label="Loading workload..." />
          </div>
        ) : workload.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No technicians have been promoted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Technician</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Active</th>
                  <th className="px-4 py-3 text-right">Assigned</th>
                  <th className="px-4 py-3 text-right">In Progress</th>
                  <th className="px-4 py-3 text-right">Resolved</th>
                  <th className="px-4 py-3 text-right">Closed</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workload.map((technician) => (
                  <tr key={technician.technicianId} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{technician.name}</p>
                      <p className="text-xs text-slate-500">{technician.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {technician.departmentName || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-indigo-700">
                      {technician.active}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{technician.assigned}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{technician.inProgress}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{technician.resolved}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{technician.closed}</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900">
                      {technician.totalAssigned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Recurring Issues
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Same category and location reported repeatedly.
            </p>
          </div>
          <div>
            <label htmlFor="recurring-min-count" className="block text-xs font-medium text-slate-600">
              Minimum reports
            </label>
            <select
              id="recurring-min-count"
              value={minCount}
              onChange={(event) => setMinCount(Number(event.target.value))}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            >
              {[2, 3, 5, 10].map((value) => (
                <option key={value} value={value}>
                  {value}+
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-4">
            <LoadingState label="Loading recurring issues..." />
          </div>
        ) : recurring.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No category and location combination has been reported {minCount}+ times.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-5 py-3 text-right">Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recurring.map((issue) => (
                  <tr
                    key={`${issue.categoryId}-${issue.location}`}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900">{issue.categoryName}</td>
                    <td className="px-4 py-3 text-slate-600">{issue.departmentName}</td>
                    <td className="px-4 py-3 text-slate-700">{issue.location}</td>
                    <td className="px-5 py-3 text-right">
                      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                        {issue.count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
