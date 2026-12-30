import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiError } from '../api/errors.js'
import { listRequests } from '../api/requests.js'
import PriorityBadge from '../components/PriorityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'REOPENED', label: 'Reopened' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

const selectClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'

const PAGE_SIZE = 10

function pageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index)
  }
  const items = [0]
  const start = Math.max(1, currentPage - 1)
  const end = Math.min(totalPages - 2, currentPage + 1)
  if (start > 1) items.push('start-ellipsis')
  for (let index = start; index <= end; index += 1) items.push(index)
  if (end < totalPages - 2) items.push('end-ellipsis')
  items.push(totalPages - 1)
  return items
}

export default function RequestsPage({ mode }) {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || ''
  const priority = searchParams.get('priority') || ''
  const q = searchParams.get('q') || ''
  const rawPage = Number.parseInt(searchParams.get('page') || '0', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 0

  const [searchInput, setSearchInput] = useState(q)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Keep the text box in sync when the query string changes (back button,
  // Clear filters, navigation from the sidebar).
  useEffect(() => {
    setSearchInput(q)
  }, [q])

  // Debounce typing so we do not fire a request per keystroke.
  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === q) return undefined
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput, q, setSearchParams])

  function updateFilter(name, value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(name, value)
        else next.delete(name)
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  function goToPage(nextPage) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (nextPage > 0) next.set('page', String(nextPage))
      else next.delete('page')
      return next
    })
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const params = { page, size: PAGE_SIZE }
    if (status) params.status = status
    if (priority) params.priority = priority
    if (q) params.q = q
    listRequests(params)
      .then((data) => {
        if (cancelled) return
        if (data.totalPages > 0 && page >= data.totalPages) {
          // The current page disappeared (for example after data changed);
          // jump back to the last page that still exists.
          goToPage(data.totalPages - 1)
          return
        }
        setResult(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load requests.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, status, priority, q, page])

  const isRequester = user?.role === 'REQUESTER'
  const isAdmin = user?.role === 'ADMIN'
  const title = mode === 'tasks' ? 'My Tasks' : isAdmin ? 'All Requests' : 'My Requests'
  const subtitle =
    mode === 'tasks'
      ? 'Requests assigned to you.'
      : isRequester
        ? 'Track the requests you have submitted.'
        : 'Every request across the organisation.'
  const requests = result?.content || []
  const hasFilters = Boolean(status || priority || q)

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        {isRequester && (
          <Link
            to="/requests/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + New Request
          </Link>
        )}
      </div>

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_170px_170px_auto] md:items-end">
          <div>
            <label htmlFor="request-search" className="block text-sm font-medium text-slate-700">
              Search
            </label>
            <div className="relative mt-1">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path strokeLinecap="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
              </svg>
              <input
                id="request-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by title or request number"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(event) => updateFilter('status', event.target.value)}
              className={selectClass}
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className="block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priority}
              onChange={(event) => updateFilter('priority', event.target.value)}
              className={selectClass}
            >
              <option value="">All priorities</option>
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters && !searchInput}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {hasFilters ? 'No requests match your search' : 'No requests yet'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {hasFilters
              ? 'Try a different search term or clear the filters.'
              : isRequester
                ? 'Submit your first request and it will appear here.'
                : 'Requests will appear here once they are created.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          ) : (
            isRequester && (
              <Link
                to="/requests/new"
                className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create a request
              </Link>
            )
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned to</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <tr key={request.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/requests/${request.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {request.requestNo}
                      </Link>
                      <p className="mt-0.5 max-w-xs truncate font-medium text-slate-900">
                        {request.title}
                      </p>
                      <p className="text-xs text-slate-500">{request.location}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{request.categoryName}</td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={request.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {request.assignedToName || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateTime(request.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
            <p className="text-xs text-slate-500">
              Showing{' '}
              <span className="font-semibold text-slate-700">
                {(result?.page ?? 0) * (result?.size ?? PAGE_SIZE) + 1}–
                {Math.min(
                  ((result?.page ?? 0) + 1) * (result?.size ?? PAGE_SIZE),
                  result?.totalElements ?? requests.length,
                )}
              </span>{' '}
              of <span className="font-semibold text-slate-700">{result?.totalElements ?? requests.length}</span>{' '}
              requests
            </p>

            {(result?.totalPages ?? 0) > 1 && (
              <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
                <button
                  type="button"
                  onClick={() => goToPage(page - 1)}
                  disabled={result.first}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                {pageItems(page, result.totalPages).map((item) =>
                  typeof item === 'number' ? (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToPage(item)}
                      aria-current={item === page ? 'page' : undefined}
                      className={`min-w-8 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        item === page
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item + 1}
                    </button>
                  ) : (
                    <span key={item} className="px-1 text-xs text-slate-400" aria-hidden="true">
                      …
                    </span>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => goToPage(page + 1)}
                  disabled={result.last}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
