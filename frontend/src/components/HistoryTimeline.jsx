import { useEffect, useState } from 'react'
import { getApiError } from '../api/errors.js'
import { getHistory } from '../api/requests.js'
import { formatDateTime, formatLabel } from '../utils/format.js'
import StatusBadge from './StatusBadge.jsx'

export default function HistoryTimeline({ requestId, refreshKey }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getHistory(requestId)
      .then((data) => {
        if (!cancelled) {
          // Show the newest event first.
          setEntries([...data].reverse())
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load history.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [requestId, refreshKey])

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">History</h2>

      {loading ? (
        <p className="mt-3 text-sm text-slate-500">Loading history...</p>
      ) : error ? (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      ) : entries.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No history recorded yet.</p>
      ) : (
        <ol className="mt-4 space-y-0">
          {entries.map((entry, index) => (
            <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
              {index < entries.length - 1 && (
                <span className="absolute left-[5px] top-4 h-full w-px bg-slate-200" aria-hidden="true" />
              )}
              <span className="relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-500 ring-4 ring-indigo-50" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {entry.oldStatus ? (
                    <>
                      <StatusBadge status={entry.oldStatus} />
                      <span className="text-xs text-slate-400">→</span>
                      <StatusBadge status={entry.newStatus} />
                    </>
                  ) : (
                    <StatusBadge status={entry.newStatus} />
                  )}
                </div>
                {entry.note && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{entry.note}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  {entry.changedByName} ({formatLabel(entry.changedByRole)}) · {formatDateTime(entry.changedAt)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
