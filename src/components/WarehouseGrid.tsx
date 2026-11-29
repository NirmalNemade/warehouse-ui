import { Box, ButtonBase, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import Inventory2Icon from '@mui/icons-material/Inventory2'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import type { Location } from '../api/types'
import { stockColors } from '../theme'

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [1, 2, 3, 4, 5]

const stateStyle = {
  FREE: { bg: stockColors.free, fg: '#fff', label: 'Free', Icon: CheckCircleOutlineIcon },
  OCCUPIED: { bg: stockColors.occupied, fg: '#fff', label: 'Occupied', Icon: Inventory2Icon },
  TRANSFER: { bg: stockColors.transferBg, fg: '#5d4300', label: 'Transfer point', Icon: SwapHorizIcon },
} as const

interface Props {
  locations: Location[]
  selected: string | null
  onSelect: (code: string) => void
}

/** The 5x5 floor. Colour is backed by an icon and a text label so state is never colour-only. */
export function WarehouseGrid({ locations, selected, onSelect }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]))
  return (
    <Box
      role="grid"
      aria-label="Warehouse floor"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '18px repeat(5, minmax(0, 1fr))', sm: '24px repeat(5, minmax(0, 1fr))' },
        gap: { xs: 0.5, sm: 1 },
        width: '100%',
      }}
    >
      <Box />
      {COLUMNS.map((c) => (
        <Typography key={c} role="columnheader" align="center" fontWeight={700} color="text.secondary" fontSize={13}>
          {c}
        </Typography>
      ))}
      {ROWS.map((r) => (
        <Box key={r} role="row" sx={{ display: 'contents' }}>
          <Typography role="rowheader" fontWeight={700} color="text.secondary" fontSize={13} sx={{ alignSelf: 'center', textAlign: 'center' }}>
            {r}
          </Typography>
          {COLUMNS.map((c) => {
            const code = `${c}${r}`
            const loc = byCode.get(code)
            if (!loc) return <Box key={code} />
            const style = stateStyle[loc.state]
            const isSelected = selected === code
            const description =
              loc.state === 'OCCUPIED'
                ? `${code}, occupied by pallet ${loc.pallet?.pallet_number}`
                : loc.state === 'FREE'
                  ? `${code}, free`
                  : `${code}, transfer point`
            return (
              <ButtonBase
                key={code}
                role="gridcell"
                data-testid={`cell-${code}`}
                data-state={loc.state}
                aria-label={description}
                aria-selected={isSelected}
                onClick={() => onSelect(code)}
                focusRipple
                sx={{
                  aspectRatio: '1 / 1',
                  minWidth: 0,
                  borderRadius: 1.5,
                  bgcolor: style.bg,
                  color: style.fg,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  justifyContent: 'space-between',
                  p: { xs: 0.5, sm: 1 },
                  textAlign: 'left',
                  border: loc.state === 'TRANSFER' ? `2px dashed ${stockColors.transfer}` : '2px solid transparent',
                  backgroundImage:
                    loc.state === 'TRANSFER'
                      ? `repeating-linear-gradient(45deg, transparent 0 8px, rgba(249,168,37,0.18) 8px 16px)`
                      : undefined,
                  outline: isSelected ? '3px solid #1f4e5f' : 'none',
                  outlineOffset: 2,
                  transition: 'background-color .2s',
                  '&:hover': { filter: 'brightness(1.08)' },
                  '&.Mui-focusVisible': { outline: '3px solid #1f4e5f' },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5 }}>
                  <Typography fontWeight={800} sx={{ fontSize: { xs: 13, sm: 18 }, lineHeight: 1 }}>{code}</Typography>
                  <style.Icon sx={{ fontSize: { xs: 14, sm: 20 }, opacity: 0.9 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography data-testid={`cell-${code}-label`} sx={{ fontSize: { xs: 9, sm: 12 }, fontWeight: 700, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {loc.state === 'TRANSFER' ? 'Transfer' : style.label}
                  </Typography>
                  {loc.pallet && (
                    <Typography noWrap sx={{ fontSize: { xs: 9, sm: 12 }, opacity: 0.95, display: { xs: 'none', sm: 'block' } }}>
                      {loc.pallet.pallet_number}
                    </Typography>
                  )}
                </Box>
              </ButtonBase>
            )
          })}
        </Box>
      ))}
    </Box>
  )
}

export function GridLegend() {
  const items = [
    { ...stateStyle.FREE, text: 'Free storage location' },
    { ...stateStyle.OCCUPIED, text: 'Occupied storage location' },
    { ...stateStyle.TRANSFER, text: 'A1: transfer point (pallets enter and leave here)' },
  ]
  return (
    <Box component="ul" aria-label="Map legend" sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 2.5 }, listStyle: 'none', p: 0, m: 0, mt: 1.5 }}>
      {items.map((i) => (
        <Box component="li" key={i.text} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box sx={{ width: 20, height: 20, borderRadius: 0.75, bgcolor: i.bg, color: i.fg, display: 'grid', placeItems: 'center', border: i.label === 'Transfer point' ? `2px dashed ${stockColors.transfer}` : 'none' }}>
            <i.Icon sx={{ fontSize: 14 }} />
          </Box>
          <Typography variant="body2">{i.text}</Typography>
        </Box>
      ))}
    </Box>
  )
}
