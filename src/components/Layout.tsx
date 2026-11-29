import { useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  AppBar, Box, Button, Chip, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon,
  ListItemText, Toolbar, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import GridViewIcon from '@mui/icons-material/GridView'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import InsightsIcon from '@mui/icons-material/Insights'
import GroupIcon from '@mui/icons-material/Group'
import LogoutIcon from '@mui/icons-material/Logout'
import { useAuth } from '../auth/AuthContext'
import { can, roleLabel } from '../auth/roles'

const DRAWER_WIDTH = 220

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

  const nav = (
    <Box component="nav" aria-label="Main" sx={{ width: DRAWER_WIDTH, pt: 1 }}>
      <List>
        {items.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            selected={item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)}
            onClick={() => setOpen(false)}
          >
            <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar sx={{ gap: 1 }}>
          {!desktop && (
            <IconButton color="inherit" edge="start" aria-label="Open menu" onClick={() => setOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontSize: { xs: 16, sm: 20 } }} noWrap>
            Warehouse Management
          </Typography>
          {user && (
            <Chip
              data-testid="current-user"
              label={`${user.username} · ${roleLabel[user.role]}`}
              size="small"
              sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'inherit', display: { xs: 'none', sm: 'flex' } }}
            />
          )}
          <Button color="inherit" startIcon={<LogoutIcon />} onClick={logout}>
            Sign out
          </Button>
        </Toolbar>
      </AppBar>

      {desktop ? (
        <Drawer variant="permanent" sx={{ width: DRAWER_WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, borderRight: '1px solid #dde3e6' } }}>
          <Toolbar />
          {nav}
        </Drawer>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)}>
          <Toolbar>
            <Typography fontWeight={700}>{user ? `${user.username} · ${user && roleLabel[user.role]}` : ''}</Typography>
          </Toolbar>
          <Divider />
          {nav}
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 1.5, sm: 3 } }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  )
}
