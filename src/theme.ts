import { createTheme } from '@mui/material/styles'

// Industrial palette: slate/teal chrome, signal green/red for stock state, safety amber for A1.
export const stockColors = {
  free: '#2e7d32',
  freeBg: '#e8f5e9',
  occupied: '#c62828',
  occupiedBg: '#ffebee',
  transfer: '#f9a825',
  transferBg: '#fff8e1',
}

export const theme = createTheme({
  palette: {
    primary: { main: '#1f4e5f' },
    secondary: { main: '#f9a825' },
    success: { main: stockColors.free },
    error: { main: stockColors.occupied },
    background: { default: '#f3f5f6', paper: '#ffffff' },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif',
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #dde3e6' } } },
    MuiAppBar: { styleOverrides: { root: { border: 'none' } } },
    MuiDrawer: { styleOverrides: { paper: { border: 'none' } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } },
  },
})
