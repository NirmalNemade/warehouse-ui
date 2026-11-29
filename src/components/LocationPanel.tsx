import { useState } from 'react'
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Divider, Typography,
} from '@mui/material'
import { errorMessage } from '../api/client'
import { useUnloadPallet } from '../api/queries'
import type { Location, OperationResult } from '../api/types'
import { formatDateTime } from './common'
import { fonts, tokens } from '../theme'

interface Props {
  location: Location
  canOperate: boolean
  onLoadHere: (code: string) => void
  onUnloaded: (result: OperationResult) => void
}

function Field({ label, value, testId, mono }: { label: string; value: React.ReactNode; testId?: string; mono?: boolean }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr)', gap: 1, py: 0.5 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600} data-testid={testId} sx={{ overflowWrap: 'anywhere', fontFamily: mono ? fonts.mono : undefined }}>{value}</Typography>
    </Box>
  )
}

export function LocationPanel({ location, canOperate, onLoadHere, onUnloaded }: Props) {
  const [confirming, setConfirming] = useState(false)
  const unload = useUnloadPallet()
  const pallet = location.pallet

  const doUnload = () => {
    if (!pallet) return
    unload.mutate(
      { location: location.code, pallet_id: pallet.id },
      {
        onSuccess: (result) => {
          setConfirming(false)
          onUnloaded(result)
        },
        onError: () => setConfirming(false),
      },
    )
  }

  return (
    <Box data-testid="location-panel">
      <Typography variant="overline" color="text.secondary">Selected location</Typography>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
        <Typography component="h2" data-testid="panel-code" sx={{ fontFamily: fonts.mono, fontSize: 40, fontWeight: 700, lineHeight: 1.1 }}>{location.code}</Typography>
        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
          color: location.state === 'FREE' ? '#22c55e' : location.state === 'OCCUPIED' ? '#ef4444' : tokens.amber }}>
          {location.state === 'TRANSFER' ? 'Transfer point' : location.state === 'FREE' ? 'Free' : 'Occupied'}
        </Typography>
      </Box>

      {unload.isError && (
        <Alert severity="error" sx={{ my: 1 }} onClose={() => unload.reset()} data-testid="unload-error">
          {errorMessage(unload.error)}
        </Alert>
      )}

      {location.state === 'TRANSFER' && (
        <Typography sx={{ mt: 1 }} color="text.secondary">
          A1 is the transfer point. New pallets are palletised here before the shuttle stores them, and unloaded pallets return here as they leave the warehouse. It never holds stock.
        </Typography>
      )}

      {location.state === 'FREE' && (
        <>
          <Typography sx={{ mt: 1 }} color="text.secondary">This storage location is free.</Typography>
          {canOperate && (
            <Button variant="contained" fullWidth sx={{ mt: 2.5 }} onClick={() => onLoadHere(location.code)}>
              Load a pallet here
            </Button>
          )}
        </>
      )}

      {pallet && (
        <>
          <Divider sx={{ my: 1.5 }} />
          <Typography variant="subtitle2" gutterBottom>Pallet details</Typography>
          <Field label="Pallet number" value={pallet.pallet_number} testId="panel-pallet-number" mono />
          <Field label="Barcode" value={pallet.barcode} testId="panel-barcode" mono />
          <Field label="Product" value={pallet.product_name} testId="panel-product" />
          <Field label="Quantity" value={pallet.quantity.toLocaleString()} testId="panel-quantity" />
          <Field label="Loaded" value={formatDateTime(pallet.loaded_at)} />
          <Field label="Loaded by" value={pallet.loaded_by ?? '—'} />
          {canOperate && (
            <Button variant="outlined" color="error" fullWidth sx={{ mt: 2.5 }} onClick={() => setConfirming(true)}>
              Unload pallet
            </Button>
          )}
        </>
      )}

      <Dialog open={confirming} onClose={() => !unload.isPending && setConfirming(false)} aria-labelledby="unload-title">
        <DialogTitle id="unload-title">Unload {pallet?.pallet_number} from {location.code}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The shuttle returns the pallet to A1 and it leaves warehouse stock. {location.code} becomes free.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirming(false)} disabled={unload.isPending}>Cancel</Button>
          <Button color="error" variant="contained" onClick={doUnload} disabled={unload.isPending}>
            {unload.isPending ? 'Unloading…' : 'Unload'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
