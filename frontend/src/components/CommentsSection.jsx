import { useEffect, useState } from 'react'
import { Alert, Avatar, Box, Button, Chip, Paper, TextField, Typography } from '@mui/material'
import SendOutlinedIcon from '@mui/icons-material/SendOutlined'
import { getApiError } from '../api/errors.js'
import { addComment, listComments } from '../api/requests.js'
import { formatDateTime } from '../utils/format.js'
import { roleLabel } from '../utils/roles.js'

function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function CommentsSection({ requestId }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let cancelled = false
    listComments(requestId)
      .then((data) => {
        if (!cancelled) setComments(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load comments.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [requestId])

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const trimmed = message.trim()
    if (!trimmed) {
      setFormError('Please write a message before posting.')
      return
    }
    setSubmitting(true)
    try {
      const created = await addComment(requestId, trimmed)
      setComments((current) => [...current, created])
      setMessage('')
    } catch (err) {
      setFormError(getApiError(err, 'Unable to post your comment.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="overline" color="text.secondary">
        Comments{comments.length > 0 ? ` (${comments.length})` : ''}
      </Typography>

      {loading ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Loading comments...
        </Typography>
      ) : error ? (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      ) : comments.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          No comments yet. Start the conversation.
        </Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 2 }}>
          {comments.map((comment) => (
            <Box component="li" key={comment.id} sx={{ display: 'flex', gap: 1.5 }}>
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  bgcolor: '#E6F0EC',
                  color: '#1F5C4A',
                }}
              >
                {initials(comment.userName)}
              </Avatar>
              <Box
                sx={{
                  minWidth: 0,
                  flex: 1,
                  borderRadius: 1.5,
                  bgcolor: '#FAF8F3',
                  border: '1px solid',
                  borderColor: 'divider',
                  px: 1.75,
                  py: 1.25,
                }}
              >
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {comment.userName}
                  </Typography>
                  <Chip
                    size="small"
                    label={roleLabel(comment.userRole)}
                    sx={{
                      height: 19,
                      fontSize: '0.64rem',
                      bgcolor: '#FFFFFF',
                      color: 'text.secondary',
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(comment.createdAt)}
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.75, whiteSpace: 'pre-wrap', color: 'text.primary' }}
                >
                  {comment.message}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2.5 }}>
        <TextField
          id="comment-message"
          label="Add a comment"
          multiline
          rows={3}
          fullWidth
          size="small"
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          error={Boolean(formError)}
          helperText={formError}
        />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.25 }}>
          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={submitting}
            startIcon={<SendOutlinedIcon sx={{ fontSize: 16 }} />}
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </Button>
        </Box>
      </Box>
    </Paper>
  )
}
