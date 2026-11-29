import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { BrandMark } from '../components/Layout'
import ShapeGrid from '../components/reactbits/ShapeGrid/ShapeGrid'
import { fonts, tokens } from '../theme'

export default function LoginPage() {
  const { login, notice, clearNotice } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    clearNotice()
    try {
      await login(username.trim(), password)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, overflow: 'hidden' }}>
      {/* Animated floor grid (React Bits ShapeGrid), purely decorative. */}
      <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0 }}>
        <ShapeGrid
          shape="square"
          cellSize={56}
          direction="diagonal"
          speed={0.25}
          lineColor="rgba(148,163,184,0.16)"
          hoverFillColor={alpha(tokens.amber, 0.22)}
          lineWidth={1}
        />
      </Box>
      <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(520px 380px at 50% 50%, ${alpha(tokens.bg, 0.85)}, ${alpha(tokens.bg, 0.15)} 75%, transparent)` }} />

      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 420,
          p: { xs: 3, sm: 4.5 },
          borderRadius: 4,
          bgcolor: alpha(tokens.surface, 0.82),
          backdropFilter: 'blur(14px)',
          border: `1px solid ${tokens.border}`,
          boxShadow: `0 30px 80px -30px rgba(0,0,0,0.8), 0 0 0 1px ${alpha(tokens.amber, 0.04)}`,
        }}
      >
        <Stack direction="row" spacing={1.75} alignItems="center" sx={{ mb: 4 }}>
          <BrandMark size={40} />
          <Box>
            <Typography variant="h5" component="h1">Warehouse Management</Typography>
            <Typography sx={{ fontFamily: fonts.mono, fontSize: 12, color: tokens.muted, letterSpacing: '0.06em' }}>
              FLOOR 01 · 24 STORAGE LOCATIONS
            </Typography>
          </Box>
        </Stack>
        <form onSubmit={submit}>
          <Stack spacing={2.25}>
            {notice && <Alert severity="info" variant="outlined">{notice}</Alert>}
            {error && <Alert severity="error" variant="outlined" data-testid="login-error">{error}</Alert>}
            <TextField label="Username" name="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
            <TextField label="Password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" variant="contained" size="large" disabled={busy || !username || !password} sx={{ py: 1.4 }}>
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </Stack>
        </form>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          Admins manage users, technicians load and unload pallets, auditors inspect stock.
        </Typography>
      </Box>
    </Box>
  )
}
