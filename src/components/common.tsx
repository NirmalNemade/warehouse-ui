import type { ReactNode } from 'react'
import { Alert, Box, CircularProgress, Paper, Typography } from '@mui/material'
import { errorMessage } from '../api/client'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: 2 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h5" component="h1">{title}</Typography>
        {subtitle && <Typography color="text.secondary" variant="body2">{subtitle}</Typography>}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 3 }} role="status">
      <CircularProgress size={22} /> <Typography color="text.secondary">{label}</Typography>
    </Box>
  )
}

export function LoadError({ error }: { error: unknown }) {
  return <Alert severity="error">{errorMessage(error)}</Alert>
}

export function StatCard({ label, value, hint, testId }: { label: string; value: ReactNode; hint?: ReactNode; testId?: string }) {
  return (
    <Paper sx={{ p: 2, minWidth: 0 }} data-testid={testId}>
      <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: '0.08em' }}>{label}</Typography>
      <Typography variant="h4" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }} data-testid={testId ? `${testId}-value` : undefined}>
        {value}
      </Typography>
      {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
    </Paper>
  )
}

export function NoAccess({ what }: { what: string }) {
  return (
    <Alert severity="warning" data-testid="no-access">
      Your role does not have access to {what}. Ask an admin if you need it.
    </Alert>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'
