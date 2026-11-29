import type { ReactNode } from 'react'
import { Alert, Box, Typography } from '@mui/material'
import { errorMessage } from '../api/client'
import { fonts, tokens } from '../theme'
import Counter from './reactbits/Counter/Counter'
import ShinyText from './reactbits/ShinyText/ShinyText'
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard'

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: 3 }}>
      <Box sx={{ minWidth: 0 }}>
        {eyebrow && <Typography variant="overline" sx={{ color: tokens.amber }}>{eyebrow}</Typography>}
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, sm: 32 } }}>{title}</Typography>
        {subtitle && <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box sx={{ p: 4 }} role="status">
      <ShinyText text={label} color={tokens.muted} shineColor={tokens.text} speed={2} style={{ fontFamily: fonts.mono, fontSize: 14 }} />
    </Box>
  )
}

export function LoadError({ error }: { error: unknown }) {
  return <Alert severity="error" variant="outlined">{errorMessage(error)}</Alert>
}

/** Panel with a pointer-following spotlight (React Bits SpotlightCard). */
export function Panel({ children, sx, testId, spotlight = true, style }: {
  children: ReactNode
  sx?: object
  testId?: string
  spotlight?: boolean
  style?: React.CSSProperties
}) {
  return (
    <SpotlightCard
      theme="dark"
      spotlightColor={tokens.amber}
      intensity={spotlight ? 0.12 : 0}
      borderGlow={spotlight ? 0.5 : 0}
      spotlightSize={320}
      data-testid={testId}
      style={{
        '--spotlight-card-surface': tokens.surface,
        '--spotlight-card-border': tokens.border,
        borderRadius: 14,
        padding: 0,
        minWidth: 0,
        ...style,
      } as React.CSSProperties}
    >
      <Box sx={{ p: { xs: 2, sm: 2.5 }, ...sx }}>{children}</Box>
    </SpotlightCard>
  )
}

/** KPI tile: rolling digits (React Bits Counter) plus an exact value for tests and screen readers. */
export function StatCard({ label, value, suffix, hint, tone, testId }: {
  label: string
  value: number
  suffix?: string
  hint?: ReactNode
  tone?: 'free' | 'occupied' | 'amber'
  testId?: string
}) {
  const accent = tone === 'free' ? '#22c55e' : tone === 'occupied' ? '#ef4444' : tone === 'amber' ? tokens.amber : tokens.text
  return (
    <Panel testId={testId}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {tone && <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: accent, boxShadow: `0 0 12px ${accent}` }} />}
        <Typography variant="overline" color="text.secondary">{label}</Typography>
      </Box>
      <Box aria-hidden="true" sx={{ mt: 0.5, color: accent, fontFamily: fonts.display, lineHeight: 1 }}>
        <Counter value={value} fontSize={38} fontWeight={700} suffix={suffix} textColor="currentColor" />
      </Box>
      <span className="sr-only" data-testid={testId ? `${testId}-value` : undefined}>{value}{suffix ?? ''}</span>
      {hint && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{hint}</Typography>}
    </Panel>
  )
}

export function NoAccess({ what }: { what: string }) {
  return (
    <Alert severity="warning" variant="outlined" data-testid="no-access">
      Your role does not have access to {what}. Ask an admin if you need it.
    </Alert>
  )
}

export function Mono({ children }: { children: ReactNode }) {
  return <Box component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.92em', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{children}</Box>
}

// eslint-disable-next-line react-refresh/only-export-components
export const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'
