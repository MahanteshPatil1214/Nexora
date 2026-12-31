import { Alert, Button } from '@mui/material'

export default function ErrorAlert({ message, onRetry, sx }) {
  if (!message) return null
  return (
    <Alert
      severity="error"
      role="alert"
      sx={sx}
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Try again
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  )
}
