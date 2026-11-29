import { useState, type FormEvent } from 'react'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, MenuItem,
  Snackbar, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import { ApiError, errorMessage } from '../api/client'
import { useUserMutations, useUsers } from '../api/queries'
import type { User } from '../api/types'
import { roleLabel } from '../auth/roles'
import { LoadError, Loading, PageHeader, Panel, formatDateTime } from '../components/common'

const PASSWORD_HINT = 'At least 12 characters, no spaces, not only digits, not a common password.'

function CreateUserDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const { create } = useUserMutations()
  const [form, setForm] = useState({ username: '', password: '', role: 'TECHNICIAN', first_name: '', last_name: '' })
  const errors = create.error instanceof ApiError ? create.error.fieldErrors : {}
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(form, {
      onSuccess: (user) => {
        onDone(`User ${user.username} was created as ${roleLabel[user.role]}.`)
        setForm({ username: '', password: '', role: 'TECHNICIAN', first_name: '', last_name: '' })
        create.reset()
      },
    })
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="create-user-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="create-user-title">Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {create.isError && !Object.keys(errors).length && <Alert severity="error">{errorMessage(create.error)}</Alert>}
            <TextField label="Username" name="new_username" value={form.username} onChange={set('username')} required error={!!errors.username} helperText={errors.username?.join(' ')} />
            <TextField label="Password" name="new_password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required error={!!errors.password} helperText={errors.password?.join(' ') ?? PASSWORD_HINT} />
            <TextField select label="Role" name="new_role" value={form.role} onChange={set('role')} inputProps={{ 'data-testid': 'new-role' }}>
              <MenuItem value="TECHNICIAN">Technician: loads and unloads pallets</MenuItem>
              <MenuItem value="AUDITOR">Auditor: read-only inspection and dashboard</MenuItem>
            </TextField>
            <Stack direction="row" spacing={1}>
              <TextField label="First name" value={form.first_name} onChange={set('first_name')} fullWidth />
              <TextField label="Last name" value={form.last_name} onChange={set('last_name')} fullWidth />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={create.isPending}>Create user</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function PasswordDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: (msg: string) => void }) {
  const { setPassword } = useUserMutations()
  const [password, setPw] = useState('')
  const err = setPassword.error instanceof ApiError ? setPassword.error.fieldErrors.password?.join(' ') ?? setPassword.error.message : null
  const close = () => { setPw(''); setPassword.reset(); onClose() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setPassword.mutate({ id: user.id, password }, { onSuccess: (r) => { onDone(r.detail); close() } })
  }
  return (
    <Dialog open={!!user} onClose={close} fullWidth maxWidth="xs" aria-labelledby="pw-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="pw-title">Reset password for {user?.username}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>Their current sessions will be signed out.</DialogContentText>
          <TextField label="New password" type="password" autoComplete="new-password" fullWidth value={password} onChange={(e) => setPw(e.target.value)} error={!!err} helperText={err ?? PASSWORD_HINT} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={setPassword.isPending || !password}>Set password</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function UsersPage() {
  const { data, error, isLoading } = useUsers()
  const { update } = useUserMutations()
  const [creating, setCreating] = useState(false)
  const [pwUser, setPwUser] = useState<User | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<User | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (isLoading) return <Loading label="Loading users…" />
  if (!data) return <LoadError error={error} />

  const patch = (user: User, body: { role?: string; is_active?: boolean }, message: string) =>
    update.mutate({ id: user.id, ...body }, {
      onSuccess: () => { setToast(message); setActionError(null) },
      onError: (e) => setActionError(errorMessage(e)),
    })

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        subtitle="Create accounts, assign auditor or technician roles, reset passwords and remove access. Admin accounts are managed by the server setup."
        actions={<Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setCreating(true)}>Create user</Button>}
      />
      {actionError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>{actionError}</Alert>}
      <Panel spotlight={false} sx={{ p: 0 }}>
        <TableContainer>
          <Table aria-label="Users">
            <TableHead>
              <TableRow><TableCell>Username</TableCell><TableCell>Role</TableCell><TableCell>Access</TableCell><TableCell>Last sign-in</TableCell><TableCell align="right">Actions</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {data.map((u) => {
                const protectedUser = u.role === 'ADMIN'
                return (
                  <TableRow key={u.id} data-testid={`user-row-${u.username}`}>
                    <TableCell>
                      <Typography fontWeight={600}>{u.username}</Typography>
                      {(u.first_name || u.last_name) && <Typography variant="body2" color="text.secondary">{u.first_name} {u.last_name}</Typography>}
                    </TableCell>
                    <TableCell>
                      {protectedUser ? (
                        <Chip label="Admin" size="small" color="primary" variant="outlined" />
                      ) : (
                        <TextField select size="small" value={u.role} aria-label={`Role for ${u.username}`}
                          onChange={(e) => patch(u, { role: e.target.value }, `${u.username} is now ${roleLabel[e.target.value as User['role']]}.`)}>
                          <MenuItem value="TECHNICIAN">Technician</MenuItem>
                          <MenuItem value="AUDITOR">Auditor</MenuItem>
                        </TextField>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={u.is_active ? 'Active' : 'Removed'} color={u.is_active ? 'success' : 'default'} variant="outlined" data-testid={`user-status-${u.username}`} />
                    </TableCell>
                    <TableCell>{formatDateTime(u.last_login)}</TableCell>
                    <TableCell align="right">
                      {protectedUser ? (
                        <Typography variant="body2" color="text.secondary">Protected</Typography>
                      ) : (
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          <Button size="small" onClick={() => setPwUser(u)}>Reset password</Button>
                          {u.is_active ? (
                            <Button size="small" color="error" onClick={() => setConfirmRemove(u)}>Remove access</Button>
                          ) : (
                            <Button size="small" onClick={() => patch(u, { is_active: true }, `Access restored for ${u.username}.`)}>Restore access</Button>
                          )}
                        </Box>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Panel>

      <CreateUserDialog open={creating} onClose={() => setCreating(false)} onDone={(m) => { setCreating(false); setToast(m) }} />
      <PasswordDialog user={pwUser} onClose={() => setPwUser(null)} onDone={setToast} />

      <Dialog open={!!confirmRemove} onClose={() => setConfirmRemove(null)} aria-labelledby="remove-title">
        <DialogTitle id="remove-title">Remove access for {confirmRemove?.username}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            They are signed out immediately and can no longer sign in. Their past stock movements stay in the record. You can restore access later.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmRemove(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => { if (confirmRemove) patch(confirmRemove, { is_active: false }, `Access removed for ${confirmRemove.username}.`); setConfirmRemove(null) }}>
            Remove access
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!toast} autoHideDuration={6000} onClose={() => setToast(null)}>
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast" sx={{ color: '#fff', bgcolor: '#15803d' }}>{toast}</Alert>
      </Snackbar>
    </>
  )
}
