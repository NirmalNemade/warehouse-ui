import { useState } from 'react'
import {
  Box, Chip, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useDashboard, usePallets } from '../api/queries'
import { LoadError, Loading, Mono, PageHeader, Panel, StatCard, formatDateTime } from '../components/common'
import { fonts, tokens } from '../theme'

const dayLabel = (iso: string, asOf: string) => {
  const d = new Date(`${iso}T00:00:00`)
  const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  return asOf === 'now' ? `${label} (now)` : label
}

function PalletSearch() {
  const [status, setStatus] = useState('IN_STOCK')
  const [q, setQ] = useState('')
  const { data, isLoading } = usePallets(status, q)
  return (
    <Panel spotlight={false}>
      <Typography variant="h6" component="h2" gutterBottom>Inspect pallets</Typography>
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}>
        <TextField size="small" label="Search number, barcode or product" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: '1 1 240px' }} />
        <TextField size="small" select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ width: 160 }}>
          <MenuItem value="IN_STOCK">In stock</MenuItem>
          <MenuItem value="UNLOADED">Unloaded</MenuItem>
          <MenuItem value="ALL">All</MenuItem>
        </TextField>
      </Box>
      <TableContainer sx={{ maxHeight: 360 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Pallet</TableCell><TableCell>Barcode</TableCell><TableCell>Product</TableCell>
              <TableCell align="right">Qty</TableCell><TableCell>Location</TableCell><TableCell>Loaded</TableCell><TableCell>Unloaded</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={7}>Loading…</TableCell></TableRow>}
            {data?.length === 0 && <TableRow><TableCell colSpan={7}>No pallets match.</TableCell></TableRow>}
            {data?.map((p) => (
              <TableRow key={p.id}>
                <TableCell><Mono>{p.pallet_number}</Mono></TableCell><TableCell><Mono>{p.barcode}</Mono></TableCell><TableCell>{p.product_name}</TableCell>
                <TableCell align="right">{p.quantity}</TableCell>
                <TableCell>{p.location}{p.status === 'UNLOADED' && <Chip size="small" label="left" sx={{ ml: 0.5 }} />}</TableCell>
                <TableCell>{formatDateTime(p.loaded_at)}</TableCell><TableCell>{formatDateTime(p.unloaded_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Panel>
  )
}

export default function DashboardPage() {
  const { data, error, isLoading } = useDashboard()
  if (isLoading) return <Loading label="Loading dashboard…" />
  if (!data) return <LoadError error={error} />
  const chartData = data.history.map((h) => ({ ...h, label: dayLabel(h.date, h.as_of) }))

  return (
    <>
      <PageHeader eyebrow="Inspection" title="Auditor dashboard" subtitle="Read-only view of occupancy, stock and recent activity. Refreshes every 5 seconds." />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' }, gap: 2, mb: 2 }}>
        <StatCard label="Occupied" value={data.occupied} tone="occupied" hint={`${data.occupancy_percent}% of ${data.capacity} locations`} testId="stat-occupied" />
        <StatCard label="Free" value={data.free} tone="free" hint={`of ${data.capacity} storage locations`} testId="stat-free" />
        <StatCard label="Units in stock" value={data.total_quantity} tone="amber" hint={`across ${data.products.length} products`} />
        <StatCard label="Movements today" value={data.movements_today.loads + data.movements_today.unloads} hint={`${data.movements_today.loads} loads · ${data.movements_today.unloads} unloads`} />
      </Box>

      <Panel spotlight={false} style={{ marginBottom: 16 }}>
        <Typography variant="h6" component="h2">Occupancy · past 7 days</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} data-testid="history-definition">
          {data.history_definition}
        </Typography>
        <Box sx={{ width: '100%', height: 280 }} data-testid="history-chart">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={tokens.border} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: tokens.muted, fontFamily: fonts.mono }} axisLine={{ stroke: tokens.border }} tickLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis domain={[0, data.capacity]} ticks={[0, 6, 12, 18, 24]} allowDecimals={false} tick={{ fontSize: 11, fill: tokens.muted, fontFamily: fonts.mono }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                contentStyle={{ background: tokens.surfaceRaised, border: `1px solid ${tokens.border}`, borderRadius: 8, color: tokens.text }}
                labelStyle={{ color: tokens.text, fontWeight: 600 }}
              />
              <Legend wrapperStyle={{ color: tokens.muted, fontSize: 13 }} />
              <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#dc2626" isAnimationActive={false} />
              <Bar dataKey="free" name="Free" stackId="a" fill="#16a34a" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Daily occupancy values" data-testid="history-table">
            <TableHead>
              <TableRow><TableCell>Day</TableCell><TableCell align="right">Occupied</TableCell><TableCell align="right">Free</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {chartData.map((h) => (
                <TableRow key={h.date}>
                  <TableCell>{h.label}</TableCell>
                  <TableCell align="right">{h.occupied}</TableCell>
                  <TableCell align="right">{h.free}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Panel>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'repeat(2, minmax(0,1fr))' }, gap: 2, mb: 2 }}>
        <Panel spotlight={false}>
          <Typography variant="h6" component="h2" gutterBottom>Stock by product</Typography>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow><TableCell>Product</TableCell><TableCell align="right">Pallets</TableCell><TableCell align="right">Units</TableCell></TableRow></TableHead>
              <TableBody>
                {data.products.length === 0 && <TableRow><TableCell colSpan={3}>The warehouse is empty.</TableCell></TableRow>}
                {data.products.map((p) => (
                  <TableRow key={p.product_name}><TableCell>{p.product_name}</TableCell><TableCell align="right">{p.pallets}</TableCell><TableCell align="right">{p.quantity}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Panel>
        <Panel spotlight={false}>
          <Typography variant="h6" component="h2" gutterBottom>Longest-stored pallets</Typography>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow><TableCell>Pallet</TableCell><TableCell>Location</TableCell><TableCell>Product</TableCell><TableCell>Loaded</TableCell></TableRow></TableHead>
              <TableBody>
                {data.oldest_pallets.map((p) => (
                  <TableRow key={p.id}><TableCell><Mono>{p.pallet_number}</Mono></TableCell><TableCell><Mono>{p.location}</Mono></TableCell><TableCell>{p.product_name}</TableCell><TableCell>{formatDateTime(p.loaded_at)}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Panel>
      </Box>

      <Panel spotlight={false} style={{ marginBottom: 16 }}>
        <Typography variant="h6" component="h2" gutterBottom>Recent movements</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>When</TableCell><TableCell>Type</TableCell><TableCell>Pallet</TableCell><TableCell>Location</TableCell><TableCell>Product</TableCell><TableCell>By</TableCell></TableRow></TableHead>
            <TableBody>
              {data.recent_movements.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{formatDateTime(m.created_at)}</TableCell>
                  <TableCell><Chip size="small" label={m.movement_type === 'LOAD' ? 'Load' : 'Unload'} variant="outlined" color={m.movement_type === 'LOAD' ? 'success' : 'warning'} /></TableCell>
                  <TableCell><Mono>{m.pallet_number}</Mono></TableCell><TableCell><Mono>{m.location}</Mono></TableCell><TableCell>{m.product_name}</TableCell><TableCell>{m.performed_by ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Panel>

      <PalletSearch />
    </>
  )
}
