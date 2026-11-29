import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, MenuItem, Stack, TextField,
} from '@mui/material'
import { ApiError, errorMessage } from '../api/client'
import { useLoadPallet } from '../api/queries'
import type { LoadInput, Location, OperationResult } from '../api/types'

interface Props {
  open: boolean
  initialLocation: string | null
  locations: Location[]
  onClose: () => void
  onLoaded: (result: OperationResult) => void
}

const empty: LoadInput = { pallet_number: '', barcode: '', product_name: '', quantity: '', location: '' }

export function LoadDialog({ open, initialLocation, locations, onClose, onLoaded }: Props) {
  const [form, setForm] = useState<LoadInput>(empty)
  const mutation = useLoadPallet()

  useEffect(() => {
    if (open) {
      setForm({ ...empty, location: initialLocation ?? '' })
      mutation.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLocation])

  const free = locations.filter((l) => l.state === 'FREE').map((l) => l.code)
  // Keep the chosen value selectable even if another session just filled it; the API will explain.
  const options = form.location && !free.includes(form.location) ? [form.location, ...free] : free
  const fieldErrors = mutation.error instanceof ApiError ? mutation.error.fieldErrors : {}
  const fieldError = (name: keyof LoadInput) => fieldErrors[name]?.join(' ')

  const update = (name: keyof LoadInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [name]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    mutation.mutate(form, { onSuccess: (result) => onLoaded(result) })
  }

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="load-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="load-title">Load pallet</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            The pallet is palletised at A1, then the shuttle moves it to the destination you choose.
          </DialogContentText>
          {mutation.isError && (
            <Alert severity="error" sx={{ mb: 2 }} data-testid="load-error">
              {errorMessage(mutation.error)}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField label="Pallet number" name="pallet_number" value={form.pallet_number} onChange={update('pallet_number')}
              required autoFocus error={!!fieldError('pallet_number')} helperText={fieldError('pallet_number') ?? 'Letters, digits and hyphens, e.g. PLT-2001'} inputProps={{ maxLength: 32 }} />
            <TextField label="Barcode" name="barcode" value={form.barcode} onChange={update('barcode')}
              required error={!!fieldError('barcode')} helperText={fieldError('barcode') ?? '4–64 letters, digits or hyphens'} inputProps={{ maxLength: 64 }} />
            <TextField label="Item / product name" name="product_name" value={form.product_name} onChange={update('product_name')}
              required error={!!fieldError('product_name')} helperText={fieldError('product_name')} inputProps={{ maxLength: 120 }} />
            <TextField label="Quantity" name="quantity" type="number" value={form.quantity} onChange={update('quantity')}
              required error={!!fieldError('quantity')} helperText={fieldError('quantity') ?? 'Whole number from 1 to 100,000'} inputProps={{ min: 1, max: 100000, step: 1, inputMode: 'numeric' }} />
            <TextField select label="Destination storage location" name="location" value={form.location} onChange={update('location')}
              required error={!!fieldError('location')}
              helperText={fieldError('location') ?? (free.length ? `${free.length} free locations` : 'The warehouse is full. Unload a pallet first.')}
              SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 320 } } } }}
              inputProps={{ 'data-testid': 'load-location' }}
            >
              {options.map((code) => (
                <MenuItem key={code} value={code}>
                  {code}{!free.includes(code) ? ' (no longer free)' : ''}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending ? 'Loading…' : 'Load pallet'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
