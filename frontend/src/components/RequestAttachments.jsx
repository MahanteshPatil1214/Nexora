import { useEffect, useState } from 'react'
import { Alert, Box, Typography } from '@mui/material'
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
    return (
      <Typography variant="body2" color="text.secondary">
        Loading photos...
      </Typography>
    )
  }
  if (error) {
    return <Alert severity="error">{error}</Alert>
  }
  if (items.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No photos attached.
      </Typography>
    )
  }

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
      {items.map((attachment) => (
        <Box
          component="figure"
          key={attachment.id}
          sx={{
            m: 0,
            overflow: 'hidden',
            borderRadius: 1.5,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: '#FAF8F3',
          }}
        >
          {attachment.url ? (
            <Box
              component="a"
              href={attachment.url}
              target="_blank"
              rel="noreferrer"
              sx={{ display: 'block', lineHeight: 0 }}
            >
              <Box
                component="img"
                src={attachment.url}
                alt={attachment.fileName}
                sx={{
                  width: '100%',
                  height: 220,
                  objectFit: 'cover',
                  display: 'block',
                  transition: 'opacity 140ms ease',
                  '&:hover': { opacity: 0.9 },
                }}
              />
            </Box>
          ) : (
            <Box
              sx={{
                height: 220,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'text.secondary',
                fontSize: '0.8rem',
              }}
            >
              Preview unavailable
            </Box>
          )}
          <Box
            component="figcaption"
            sx={{
              borderTop: '1px solid',
              borderColor: 'divider',
              bgcolor: '#FFFFFF',
              px: 1.5,
              py: 1,
              fontSize: '0.74rem',
              color: 'text.secondary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {attachment.fileName} · uploaded by {attachment.uploadedByName}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
