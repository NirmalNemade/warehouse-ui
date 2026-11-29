import { alpha, createTheme } from '@mui/material/styles'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'

// Control-room palette: deep blue-black chrome, safety amber for A1 and primary
// actions, signal green/red for stock state (both pass 4.5:1 with white text).
export const tokens = {
  bg: '#0a0e11',
  surface: '#11171b',
  surfaceRaised: '#161e23',
  border: 'rgba(148, 163, 184, 0.14)',
  text: '#e7edf0',
  muted: '#8b9ba4',
  amber: '#f5b400',
  amberInk: '#1d1500',
  free: '#15803d',
  freeDeep: '#0f6630',
  occupied: '#c62828',
  occupiedDeep: '#951b1b',
  info: '#38bdf8',
}

export const fonts = {
  display: '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif',
  body: '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Menlo, monospace',
}

// Kept for components that import the older names.
export const stockColors = {
  free: tokens.free,
  occupied: tokens.occupied,
  transfer: tokens.amber,
}

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: tokens.amber, contrastText: tokens.amberInk },
    secondary: { main: tokens.info },
    success: { main: '#22c55e', dark: tokens.free },
    error: { main: '#ef4444', dark: tokens.occupied },
    warning: { main: tokens.amber },
    info: { main: tokens.info },
    background: { default: tokens.bg, paper: tokens.surface },
    text: { primary: tokens.text, secondary: tokens.muted },
    divider: tokens.border,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: fonts.body,
    h4: { fontFamily: fonts.display, fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontFamily: fonts.display, fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontFamily: fonts.display, fontWeight: 600 },
    overline: { fontWeight: 600, letterSpacing: '0.12em', fontSize: 11 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: tokens.bg,
          backgroundImage: `radial-gradient(1200px 600px at 80% -10%, ${alpha(tokens.amber, 0.06)}, transparent 60%)`,
          backgroundAttachment: 'fixed',
        },
        '::selection': { background: alpha(tokens.amber, 0.35) },
        '.sr-only': {
          position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden',
          clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0,
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8 },
        containedPrimary: { '&:hover': { backgroundColor: '#ffc72c' } },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none', border: `1px solid ${tokens.border}` } },
    },
    MuiDialog: { styleOverrides: { paper: { backgroundColor: tokens.surfaceRaised } } },
    MuiDrawer: { styleOverrides: { paper: { backgroundColor: tokens.surface, border: 'none' } } },
    MuiAppBar: { styleOverrides: { root: { border: 'none' } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.border },
        head: { fontWeight: 600, color: tokens.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', backgroundColor: tokens.surface },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: tokens.surfaceRaised, border: `1px solid ${tokens.border}`, fontSize: 12 } } },
    MuiSnackbarContent: { styleOverrides: { root: { backgroundColor: tokens.surfaceRaised } } },
  },
})
