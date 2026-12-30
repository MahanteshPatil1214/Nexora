import { useEffect, useState } from 'react'
import { downloadAttachment, listAttachments } from '../api/requests.js'
import { getApiError } from '../api/errors.js'

export default function RequestAttachments({ requestId }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const createdUrls = []

    async function load() {
      try {
        const attachments = await listAttachments(requestId)
        const withUrls = await Promise.all(
          attachments.map(async (attachment) => {
            try {
              const blob = await downloadAttachment(attachment.id)
              if (cancelled) return { ...attachment, url: null }
              const url = URL.createObjectURL(blob)
              createdUrls.push(url)
              return { ...attachment, url }
            } catch {
              return { ...attachment, url: null }
            }
          }),
        )
        if (!cancelled) setItems(withUrls)
      } catch (err) {
        if (!cancelled) setError(getApiError(err, 'Unable to load photos.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
      createdUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [requestId])

  if (loading) {
    return <p className="text-sm text-slate-500">Loading photos...</p>
  }
  if (error) {
    return <p className="text-sm text-red-600">{error}</p>
  }
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No photos attached.</p>
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map((attachment) => (
        <figure
          key={attachment.id}
          className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
        >
          {attachment.url ? (
            <a href={attachment.url} target="_blank" rel="noreferrer">
              <img
                src={attachment.url}
                alt={attachment.fileName}
                className="h-56 w-full object-cover transition-opacity hover:opacity-90"
              />
            </a>
          ) : (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              Preview unavailable
            </div>
          )}
          <figcaption className="truncate border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
            {attachment.fileName} · uploaded by {attachment.uploadedByName}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
