import { Box, Chip, LinearProgress, Paper, Typography } from '@mui/material'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import { useShuttle } from '../api/queries'
import { LoadError, Loading, PageHeader, formatDateTime } from '../components/common'

const statusColor = { IDLE: 'success', BUSY: 'info', CHARGING: 'warning', MAINTENANCE: 'warning', OFFLINE: 'error' } as const

export default function ShuttlePage() {
  const { data, error, isLoading } = useShuttle()
  if (isLoading) return <Loading label="Loading shuttle status…" />
  if (!data) return <LoadError error={error} />
  const batteryColor = data.battery_percent < 20 ? 'error' : data.battery_percent < 50 ? 'warning' : 'success'

  return (
    <>
      <PageHeader title="Shuttle status" subtitle="Values stored in the warehouse database. Operations complete instantly in this application." />
      <Paper sx={{ p: 3, maxWidth: 520 }} data-testid="shuttle-card">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <LocalShippingIcon color="primary" sx={{ fontSize: 40 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" color="text.secondary">Shuttle identifier</Typography>
            <Typography variant="h5" data-testid="shuttle-id">{data.identifier}</Typography>
          </Box>
          <Chip sx={{ ml: 'auto' }} color={statusColor[data.status]} label={data.status.charAt(0) + data.status.slice(1).toLowerCase()} data-testid="shuttle-status" />
        </Box>
        <Typography variant="overline" color="text.secondary">Battery</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <LinearProgress
            variant="determinate"
            value={data.battery_percent}
            color={batteryColor}
            sx={{ flexGrow: 1, height: 12, borderRadius: 6 }}
            aria-label="Battery level"
          />
          <Typography fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }} data-testid="shuttle-battery">
            {data.battery_percent}%
          </Typography>
        </Box>
        <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: '110px minmax(0,1fr)', rowGap: 1 }}>
          <Typography variant="body2" color="text.secondary">Last task</Typography>
          <Typography variant="body2" fontWeight={600}>{data.last_task || '—'}</Typography>
          <Typography variant="body2" color="text.secondary">Last task at</Typography>
          <Typography variant="body2" fontWeight={600}>{formatDateTime(data.last_task_at)}</Typography>
        </Box>
      </Paper>
    </>
  )
}
