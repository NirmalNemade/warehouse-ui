import { useState } from 'react'
import { Alert, Box, Button, Drawer, LinearProgress, Snackbar, Typography, useMediaQuery, useTheme } from '@mui/material'
import AddBoxIcon from '@mui/icons-material/AddBoxRounded'
import TouchAppIcon from '@mui/icons-material/TouchAppRounded'
import { useWarehouseMap } from '../api/queries'
import type { OperationResult } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { can } from '../auth/roles'
import { GridLegend, WarehouseGrid } from '../components/WarehouseGrid'
import { LoadDialog } from '../components/LoadDialog'
import { LocationPanel } from '../components/LocationPanel'
import { LoadError, Loading, PageHeader, Panel, StatCard } from '../components/common'
import { fonts, tokens } from '../theme'

function LiveIndicator({ updatedAt }: { updatedAt: number }) {
  return (
    <Box component="span" data-testid="last-updated" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <Box
        component="span"
        sx={{
          width: 8, height: 8, borderRadius: '50%', bgcolor: '#22c55e',
          animation: 'pulse 2s ease-in-out infinite',
          '@keyframes pulse': { '0%,100%': { boxShadow: '0 0 0 0 rgba(34,197,94,.6)' }, '50%': { boxShadow: '0 0 0 6px rgba(34,197,94,0)' } },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      />
      Live · refreshed <Box component="span" sx={{ fontFamily: fonts.mono }}>{new Date(updatedAt).toLocaleTimeString()}</Box>
    </Box>
  )
}

export default function MapPage() {
  const { user } = useAuth()
  const canOperate = can.operateStock(user?.role)
  const { data, error, isLoading, dataUpdatedAt, isRefetchError } = useWarehouseMap()
  const [selected, setSelected] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [loadTarget, setLoadTarget] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const theme = useTheme()
  const desktop = useMediaQuery(theme.breakpoints.up('lg'))

  if (isLoading) return <Loading label="Loading the warehouse map…" />
  if (!data) return <LoadError error={error} />

  const selectedLocation = data.locations.find((l) => l.code === selected) ?? null
  const utilisation = Math.round((data.occupied / data.capacity) * 100)

  const openLoad = (code: string | null) => {
    setLoadTarget(code)
    setLoadOpen(true)
  }
  const done = (result: OperationResult) => setToast(result.detail)

  const panel = selectedLocation && (
    <LocationPanel location={selectedLocation} canOperate={canOperate} onLoadHere={(code) => openLoad(code)} onUnloaded={done} />
  )

  return (
    <>
      <PageHeader
        eyebrow="Floor 01"
        title="Warehouse map"
        subtitle={<LiveIndicator updatedAt={dataUpdatedAt} />}
        actions={
          canOperate && (
            <Button variant="contained" size="large" startIcon={<AddBoxIcon />} onClick={() => openLoad(null)} disabled={data.free === 0}>
              Load
            </Button>
          )
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }, gap: 2, mb: 3 }}>
        <StatCard label="Occupied" value={data.occupied} tone="occupied" hint={`of ${data.capacity} storage locations`} testId="kpi-occupied" />
        <StatCard label="Free" value={data.free} tone="free" hint="ready for loading" testId="kpi-free" />
        <Box sx={{ gridColumn: { xs: 'span 2', md: 'auto' } }}>
        <Panel style={{ height: '100%' }}>
          <Typography variant="overline" color="text.secondary">Utilisation</Typography>
          <Typography sx={{ fontFamily: fonts.display, fontSize: 38, fontWeight: 700, lineHeight: 1, mt: 0.5 }}>{utilisation}%</Typography>
          <LinearProgress
            variant="determinate"
            value={utilisation}
            aria-label="Storage utilisation"
            sx={{ mt: 1.5, height: 6, borderRadius: 3, bgcolor: 'rgba(34,197,94,0.25)', '& .MuiLinearProgress-bar': { bgcolor: '#ef4444', borderRadius: 3 } }}
          />
        </Panel>
        </Box>
      </Box>

      {isRefetchError && (
        <Alert severity="warning" variant="outlined" sx={{ mb: 2 }}>
          Lost contact with the server. Showing the last known state; retrying automatically.
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        <Panel spotlight={false} style={{ flex: '1 1 auto', maxWidth: 760 }}>
          <WarehouseGrid locations={data.locations} selected={selected} onSelect={setSelected} />
          <GridLegend />
        </Panel>
        {desktop && (
          <Panel style={{ width: 360, flexShrink: 0, position: 'sticky', top: 96 }}>
            {panel ?? (
              <Box sx={{ py: 4, textAlign: 'center', color: tokens.muted }}>
                <TouchAppIcon sx={{ fontSize: 36, mb: 1, color: tokens.amber, opacity: 0.8 }} />
                <Typography fontWeight={600} color="text.primary">Select a location</Typography>
                <Typography variant="body2">
                  See its pallet{canOperate ? ', load into it or unload it' : ' and placement details'}.
                </Typography>
              </Box>
            )}
          </Panel>
        )}
      </Box>

      {!desktop && (
        <Drawer
          anchor="bottom"
          open={!!selectedLocation && !loadOpen}
          onClose={() => setSelected(null)}
          PaperProps={{ sx: { p: 2.5, borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '80vh', borderTop: `1px solid ${tokens.border}` } }}
        >
          <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: tokens.border, mx: 'auto', mb: 2 }} />
          {panel}
        </Drawer>
      )}

      <LoadDialog
        open={loadOpen}
        initialLocation={loadTarget}
        locations={data.locations}
        onClose={() => setLoadOpen(false)}
        onLoaded={(result) => {
          setLoadOpen(false)
          setSelected(result.pallet.location)
          done(result)
        }}
      />

      <Snackbar open={!!toast} autoHideDuration={6000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast" sx={{ color: '#fff', bgcolor: tokens.free }}>
          {toast}
        </Alert>
      </Snackbar>
    </>
  )
}
