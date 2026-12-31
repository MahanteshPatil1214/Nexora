import { Box, Paper, Typography } from '@mui/material'

export default function SummaryCard({ label, value, icon, tone = 'primary' }) {
  const tones = {
    primary: { bg: '#E6F0EC', fg: '#1F5C4A' },
    info: { bg: '#E8F0F4', fg: '#2F6077' },
    warning: { bg: '#FAF0DD', fg: '#8A5512' },
    success: { bg: '#E6F2EA', fg: '#2B6A47' },
    neutral: { bg: '#EFECE5', fg: '#58625C' },
    clay: { bg: '#F8EBE2', fg: '#9A4E29' },
  }
  const palette = tones[tone] || tones.primary
  return (
    <Paper variant="outlined" sx={{ p: 2.25, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', fontSize: '0.66rem', lineHeight: 1.3 }}
        >
          {label}
        </Typography>
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: palette.bg,
            color: palette.fg,
            flexShrink: 0,
            '& svg': { fontSize: 18 },
          }}
        >
          {icon}
        </Box>
      </Box>
      <Typography
        sx={{
          mt: 1.5,
          fontSize: '1.9rem',
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: '-0.03em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
    </Paper>
  )
}
