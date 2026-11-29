import { useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  AppBar, Avatar, Box, Button, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Toolbar,
  Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import MenuIcon from '@mui/icons-material/Menu'
import GridViewIcon from '@mui/icons-material/GridViewRounded'
import LocalShippingIcon from '@mui/icons-material/LocalShippingRounded'
import InsightsIcon from '@mui/icons-material/InsightsRounded'
import GroupIcon from '@mui/icons-material/GroupRounded'
import LogoutIcon from '@mui/icons-material/LogoutRounded'
import { useAuth } from '../auth/AuthContext'
import { can, roleLabel } from '../auth/roles'
import { fonts, tokens } from '../theme'

const DRAWER_WIDTH = 248

/** Brand mark: a miniature 5x5 floor with A1 in amber. */
export function BrandMark({ size = 30 }: { size?: number }) {
  const cells = Array.from({ length: 25 }, (_, i) => i)
  const filled = new Set([1, 2, 5, 7, 8, 11, 13, 14, 16, 19, 20, 22, 23])
  return (
    <Box aria-hidden="true" sx={{ width: size, height: size, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '2px', flexShrink: 0 }}>
      {cells.map((i) => (
        <Box key={i} sx={{ borderRadius: '1.5px', bgcolor: i === 0 ? tokens.amber : filled.has(i) ? tokens.occupied : tokens.free, opacity: i === 0 ? 1 : 0.9 }} />
      ))}
    </Box>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const theme = useTheme()
  const desktop = useMediaQuery(theme.breakpoints.up('md'))
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const items = [
    { to: '/', label: 'Warehouse map', icon: <GridViewIcon />, show: true },
    { to: '/shuttle', label: 'Shuttle', icon: <LocalShippingIcon />, show: true },
    { to: '/dashboard', label: 'Auditor dashboard', icon: <InsightsIcon />, show: can.viewDashboard(user?.role) },
    { to: '/users', label: 'Users', icon: <GroupIcon />, show: can.manageUsers(user?.role) },
  ].filter((i) => i.show)

  const sidebar = (
    <Box sx={{ width: DRAWER_WIDTH, height: '100%', display: 'flex', flexDirection: 'column', borderRight: `1px solid ${tokens.border}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, height: 72 }}>
        <BrandMark />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: fonts.display, fontWeight: 700, lineHeight: 1.1 }}>Warehouse</Typography>
          <Typography sx={{ fontFamily: fonts.mono, fontSize: 11, color: tokens.muted, letterSpacing: '0.08em' }}>FLOOR 01 · 5×5</Typography>
        </Box>
      </Box>
      <Box component="nav" aria-label="Main" sx={{ px: 1.5, pt: 1, flexGrow: 1 }}>
        <List disablePadding sx={{ display: 'grid', gap: 0.5 }}>
          {items.map((item) => {
            const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
            return (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                onClick={() => setOpen(false)}
                sx={{
                  borderRadius: 2,
                  color: active ? tokens.text : tokens.muted,
                  bgcolor: active ? alpha(tokens.amber, 0.1) : 'transparent',
                  boxShadow: active ? `inset 2px 0 0 ${tokens.amber}` : 'none',
                  '&:hover': { bgcolor: alpha(tokens.amber, 0.06), color: tokens.text },
                  '& .MuiListItemIcon-root': { color: active ? tokens.amber : 'inherit' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: active ? 600 : 500, fontSize: 14 }} />
              </ListItemButton>
            )
          })}
        </List>
      </Box>
      {user && (
        <Box sx={{ m: 1.5, p: 1.5, borderRadius: 2, border: `1px solid ${tokens.border}`, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: alpha(tokens.amber, 0.15), color: tokens.amber, fontSize: 14, fontWeight: 700 }}>
            {user.username.slice(0, 2).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography noWrap fontWeight={600} fontSize={14}>{user.username}</Typography>
            <Typography noWrap fontSize={12} color="text.secondary">{roleLabel[user.role]}</Typography>
          </Box>
        </Box>
      )}
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {desktop ? (
        <Drawer variant="permanent" sx={{ width: DRAWER_WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}>
          {sidebar}
        </Drawer>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)}>{sidebar}</Drawer>
      )}

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          color="transparent"
          sx={{ backdropFilter: 'blur(12px)', bgcolor: alpha(tokens.bg, 0.72), borderBottom: `1px solid ${tokens.border}` }}
        >
          <Toolbar sx={{ gap: 1, minHeight: { xs: 60, md: 72 } }}>
            {!desktop && (
              <>
                <IconButton color="inherit" edge="start" aria-label="Open menu" onClick={() => setOpen(true)}>
                  <MenuIcon />
                </IconButton>
                <BrandMark size={22} />
              </>
            )}
            <Box sx={{ flexGrow: 1 }} />
            {user && (
              <Box
                data-testid="current-user"
                sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1, px: 1.5, py: 0.5, borderRadius: 99, border: `1px solid ${tokens.border}`, fontSize: 13 }}
              >
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#22c55e', boxShadow: '0 0 8px #22c55e' }} />
                {`${user.username} · ${roleLabel[user.role]}`}
              </Box>
            )}
            <Button color="inherit" startIcon={<LogoutIcon />} onClick={logout} sx={{ color: tokens.muted, '&:hover': { color: tokens.text } }}>
              Sign out
            </Button>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, sm: 3, lg: 4 }, maxWidth: 1400, width: '100%' }}>
          {children}
        </Box>
      </Box>
    </Box>
  )
}
