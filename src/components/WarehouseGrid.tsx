import { Box, ButtonBase, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineRounded'
import Inventory2Icon from '@mui/icons-material/Inventory2Rounded'
import SwapHorizIcon from '@mui/icons-material/SwapHorizRounded'
import type { Location } from '../api/types'
import { fonts, tokens } from '../theme'

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [1, 2, 3, 4, 5]

const stateStyle = {
  FREE: {
    label: 'Free',
    Icon: CheckCircleOutlineIcon,
    fg: '#ffffff',
    background: `linear-gradient(160deg, ${tokens.free} 0%, ${tokens.freeDeep} 100%)`,
    glow: alpha('#22c55e', 0.35),
  },
  OCCUPIED: {
    label: 'Occupied',
    Icon: Inventory2Icon,
    fg: '#ffffff',
    background: `linear-gradient(160deg, ${tokens.occupied} 0%, ${tokens.occupiedDeep} 100%)`,
    glow: alpha('#ef4444', 0.35),
  },
  TRANSFER: {
    label: 'Transfer',
    Icon: SwapHorizIcon,
    fg: tokens.amber,
    background: `repeating-linear-gradient(135deg, ${alpha(tokens.amber, 0.14)} 0 10px, ${alpha(tokens.amber, 0.04)} 10px 20px)`,
    glow: alpha(tokens.amber, 0.35),
  },
} as const

interface Props {
  locations: Location[]
  selected: string | null
  onSelect: (code: string) => void
}

/** The 5x5 floor. Colour is backed by an icon and a text label, so state is never colour-only. */
export function WarehouseGrid({ locations, selected, onSelect }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]))
  const axis = { fontFamily: fonts.mono, fontSize: 12, color: tokens.muted, textAlign: 'center' as const }
  return (
    <Box
      role="grid"
      aria-label="Warehouse floor"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '16px repeat(5, minmax(0, 1fr))', sm: '22px repeat(5, minmax(0, 1fr))' },
        gap: { xs: 0.75, sm: 1.25 },
        width: '100%',
      }}
    >
      <Box />
      {COLUMNS.map((c) => (
        <Typography key={c} role="columnheader" sx={axis}>{c}</Typography>
      ))}
      {ROWS.map((r) => (
        <Box key={r} role="row" sx={{ display: 'contents' }}>
          <Typography role="rowheader" sx={{ ...axis, alignSelf: 'center' }}>{r}</Typography>
          {COLUMNS.map((c) => {
            const code = `${c}${r}`
            const loc = byCode.get(code)
            if (!loc) return <Box key={code} />
            const style = stateStyle[loc.state]
            const isSelected = selected === code
            const transfer = loc.state === 'TRANSFER'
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
                  position: 'relative',
                  aspectRatio: '1 / 1',
                  minWidth: 0,
                  borderRadius: { xs: 1.5, sm: 2 },
                  background: style.background,
                  color: style.fg,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  justifyContent: 'space-between',
                  p: { xs: 0.75, sm: 1.25 },
                  textAlign: 'left',
                  border: transfer ? `1.5px dashed ${tokens.amber}` : '1px solid rgba(255,255,255,0.10)',
                  boxShadow: isSelected
                    ? `0 0 0 2px ${tokens.bg}, 0 0 0 4px ${tokens.amber}, 0 10px 30px -8px ${style.glow}`
                    : `inset 0 1px 0 rgba(255,255,255,0.12), 0 6px 18px -10px ${style.glow}`,
                  transition: 'transform .15s ease, box-shadow .2s ease, filter .2s ease',
                  '&:hover': { transform: 'translateY(-2px)', filter: 'brightness(1.08)' },
                  '&.Mui-focusVisible': { boxShadow: `0 0 0 2px ${tokens.bg}, 0 0 0 4px ${tokens.amber}` },
                  '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5 }}>
                  <Typography sx={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: { xs: 13, sm: 19 }, lineHeight: 1, letterSpacing: '-0.02em' }}>
                    {code}
                  </Typography>
                  <style.Icon sx={{ fontSize: { xs: 14, sm: 20 }, opacity: 0.9 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    data-testid={`cell-${code}-label`}
                    sx={{ fontSize: { xs: 8.5, sm: 11 }, fontWeight: 700, lineHeight: 1.2, textTransform: 'uppercase', letterSpacing: '0.08em' }}
                  >
                    {style.label}
                  </Typography>
                  {loc.pallet && (
                    <Typography noWrap sx={{ fontFamily: fonts.mono, fontSize: { xs: 9, sm: 11.5 }, opacity: 0.85, display: { xs: 'none', sm: 'block' } }}>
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
    { ...stateStyle.FREE, text: 'Free storage location', border: 'none' },
    { ...stateStyle.OCCUPIED, text: 'Occupied storage location', border: 'none' },
    { ...stateStyle.TRANSFER, text: 'A1 transfer point: pallets enter and leave here', border: `1.5px dashed ${tokens.amber}` },
  ]
  return (
    <Box component="ul" aria-label="Map legend" sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.25, sm: 3 }, listStyle: 'none', p: 0, m: 0, mt: 2.5 }}>
      {items.map((i) => (
        <Box component="li" key={i.text} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 22, height: 22, borderRadius: 1, background: i.background, color: i.fg, display: 'grid', placeItems: 'center', border: i.border }}>
            <i.Icon sx={{ fontSize: 14 }} />
          </Box>
          <Typography variant="body2" color="text.secondary">{i.text}</Typography>
        </Box>
      ))}
    </Box>
  )
}
