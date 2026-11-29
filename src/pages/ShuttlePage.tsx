import { Box, Typography } from '@mui/material'
import { useShuttle } from '../api/queries'
import { LoadError, Loading, PageHeader, Panel, formatDateTime } from '../components/common'
import SplitFlapText from '../components/reactbits/SplitFlapText/SplitFlapText'
import SloshGauge from '../components/reactbits/SloshGauge/SloshGauge'
import { fonts, tokens } from '../theme'

const BOARD_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- '

function BoardRow({ label, text, testId }: { label: string; text: string; testId: string }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">{label}</Typography>
      {/* Departure-board display (React Bits SplitFlapText); the exact value is in the sr-only span. */}
      <Box aria-hidden="true" sx={{ mt: 0.5, overflowX: 'auto' }}>
        <SplitFlapText
          text={text}
          charset={BOARD_CHARSET}
          fontSize="clamp(20px, 4.2vw, 34px)"
          tileColor="#1b2329"
          textColor={tokens.amber}
          gap={4}
          loop={false}
          padTo={text.length}
          align="left"
        />
      </Box>
      <span className="sr-only" data-testid={testId}>{text}</span>
    </Box>
  )
}

export default function ShuttlePage() {
  const { data, error, isLoading } = useShuttle()
  if (isLoading) return <Loading label="Loading shuttle status…" />
  if (!data) return <LoadError error={error} />
  const level = data.battery_percent < 20 ? '#ef4444' : data.battery_percent < 50 ? tokens.amber : '#22c55e'

  return (
    <>
      <PageHeader
        eyebrow="Equipment"
        title="Shuttle status"
        subtitle="Values stored in the warehouse database. Transfers complete instantly in this application."
      />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,1.6fr) minmax(0,1fr)' }, gap: 2, maxWidth: 1000 }}>
        <Panel testId="shuttle-card">
          <Box sx={{ display: 'grid', gap: 3 }}>
            <BoardRow label="Shuttle identifier" text={data.identifier} testId="shuttle-id" />
            <BoardRow label="Status" text={data.status} testId="shuttle-status" />
            <Box sx={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr)', rowGap: 1, columnGap: 2, pt: 2, borderTop: `1px solid ${tokens.border}` }}>
              <Typography variant="body2" color="text.secondary">Last task</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontFamily: fonts.mono }}>{data.last_task || '—'}</Typography>
              <Typography variant="body2" color="text.secondary">Last task at</Typography>
              <Typography variant="body2" fontWeight={600}>{formatDateTime(data.last_task_at)}</Typography>
              <Typography variant="body2" color="text.secondary">Record updated</Typography>
              <Typography variant="body2" fontWeight={600}>{formatDateTime(data.updated_at)}</Typography>
            </Box>
          </Box>
        </Panel>
        <Panel>
          <Typography variant="overline" color="text.secondary">Battery</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mt: 1 }}>
            {/* Liquid gauge (React Bits SloshGauge), read-only. */}
            <SloshGauge
              value={data.battery_percent}
              interactive={false}
              showValue={false}
              liquidColor={level}
              glassColor="rgba(148,163,184,0.10)"
              width={96}
              height={190}
              ticks={4}
              ariaLabel="Battery level"
              unit="%"
            />
            <Box>
              <Typography data-testid="shuttle-battery" sx={{ fontFamily: fonts.display, fontSize: 48, fontWeight: 700, lineHeight: 1, color: level }}>
                {data.battery_percent}%
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {data.battery_percent < 20 ? 'Low: needs charging' : data.battery_percent < 50 ? 'Moderate' : 'Healthy charge'}
              </Typography>
            </Box>
          </Box>
        </Panel>
      </Box>
    </>
  )
}
