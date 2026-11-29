import { useState } from 'react'
import { Alert, Box, Button, Chip, Drawer, Paper, Snackbar, Typography, useMediaQuery, useTheme } from '@mui/material'
import AddBoxIcon from '@mui/icons-material/AddBox'
import { useWarehouseMap } from '../api/queries'
import type { OperationResult } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { can } from '../auth/roles'
import { GridLegend, WarehouseGrid } from '../components/WarehouseGrid'
import { LoadDialog } from '../components/LoadDialog'
import { LocationPanel } from '../components/LocationPanel'
import { LoadError, Loading, PageHeader } from '../components/common'

export default function MapPage() {
  const { user } = useAuth()
  const canOperate = can.operateStock(user?.role)
  const { data, error, isLoading, dataUpdatedAt, isRefetchError } = useWarehouseMap()
  const [selected, setSelected] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [loadTarget, setLoadTarget] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const theme = useTheme()
  const desktop = useMediaQuery(theme.breakpoints.up('md'))

  if (isLoading) return <Loading label="Loading the warehouse map…" />
  if (!data) return <LoadError error={error} />

  const selectedLocation = data.locations.find((l) => l.code === selected) ?? null

  const openLoad = (code: string | null) => {
    setLoadTarget(code)
    setLoadOpen(true)
  }
  const done = (result: OperationResult) => setToast(result.detail)

  const panel = selectedLocation && (
    <LocationPanel
      location={selectedLocation}
      canOperate={canOperate}
      onLoadHere={(code) => openLoad(code)}
      onUnloaded={done}
    />
  )

  return (
    <>
      <PageHeader
        title="Warehouse map"
        subtitle={
          <span data-testid="last-updated">
            Updates automatically · last refreshed {new Date(dataUpdatedAt).toLocaleTimeString()}
          </span>
        }
        actions={
          canOperate && (
            <Button variant="contained" startIcon={<AddBoxIcon />} onClick={() => openLoad(null)} disabled={data.free === 0}>
              Load
            </Button>
          )
        }
      />

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        <Chip color="error" label={`Occupied: ${data.occupied}`} data-testid="count-occupied" />
        <Chip color="success" label={`Free: ${data.free}`} data-testid="count-free" />
        <Chip variant="outlined" label={`Storage capacity: ${data.capacity}`} />
      </Box>

      {isRefetchError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Lost contact with the server. Showing the last known state; retrying automatically.
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, flex: '1 1 auto', maxWidth: 680, minWidth: 0 }}>
          <WarehouseGrid locations={data.locations} selected={selected} onSelect={setSelected} />
          <GridLegend />
          {!selected && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Select a location to see its details{canOperate ? ', load into it or unload its pallet' : ''}.
            </Typography>
          )}
        </Paper>
        {desktop && (
          <Paper sx={{ p: 2.5, width: 340, flexShrink: 0, position: 'sticky', top: 88 }}>
            {panel ?? <Typography color="text.secondary">No location selected.</Typography>}
          </Paper>
        )}
      </Box>

      {!desktop && (
        <Drawer anchor="bottom" open={!!selectedLocation && !loadOpen} onClose={() => setSelected(null)}
          PaperProps={{ sx: { p: 2.5, borderTopLeftRadius: 12, borderTopRightRadius: 12, maxHeight: '80vh' } }}>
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
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast">
          {toast}
        </Alert>
      </Snackbar>
    </>
  )
}
