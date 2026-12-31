import { Link } from 'react-router-dom'
import { formatDateTime } from '../utils/format.js'
import PriorityBadge from './PriorityBadge.jsx'
import StatusBadge from './StatusBadge.jsx'

export default function RecentRequests({ requests, emptyTitle, emptyDescription }) {
  if (!requests?.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-700">{emptyTitle}</p>
        {emptyDescription && <p className="mt-1 text-sm text-slate-500">{emptyDescription}</p>}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Request</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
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
                  <p className="mt-0.5 max-w-md truncate font-medium text-slate-900">{request.title}</p>
                  <p className="text-xs text-slate-500">{request.location}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">{request.categoryName}</td>
                <td className="px-4 py-3">
                  <PriorityBadge priority={request.priority} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={request.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {formatDateTime(request.updatedAt || request.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
