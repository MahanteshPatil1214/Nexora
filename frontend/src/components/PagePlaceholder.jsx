import { Typography } from '@mui/material'

export default function PagePlaceholder({ title, description }) {
  return (
    <div>
      <Typography variant="h1">{title}</Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {description}
        </Typography>
      )}
    </div>
  )
}
