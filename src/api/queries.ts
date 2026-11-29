import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Dashboard, LoadInput, OperationResult, Pallet, Shuttle, User, WarehouseMap } from './types'

// The brief asks for other sessions' changes within 5 seconds; polling every 3s leaves headroom.
export const POLL_MS = 3000

export const keys = {
  map: ['warehouse'] as const,
  shuttle: ['shuttle'] as const,
  dashboard: ['dashboard'] as const,
  users: ['users'] as const,
  pallets: (status: string, q: string) => ['pallets', status, q] as const,
}

export const useWarehouseMap = () =>
  useQuery({ queryKey: keys.map, queryFn: () => api<WarehouseMap>('/api/warehouse/'), refetchInterval: POLL_MS })

export const useShuttle = () =>
  useQuery({ queryKey: keys.shuttle, queryFn: () => api<Shuttle>('/api/shuttle/'), refetchInterval: 5000 })

export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>('/api/dashboard/'), refetchInterval: 5000 })

export const usePallets = (status: string, q: string) =>
  useQuery({
    queryKey: keys.pallets(status, q),
    queryFn: () => api<Pallet[]>(`/api/pallets/?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`),
  })

export const useUsers = () => useQuery({ queryKey: keys.users, queryFn: () => api<User[]>('/api/users/') })

function useInvalidateStock() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: keys.map })
    qc.invalidateQueries({ queryKey: keys.dashboard })
    qc.invalidateQueries({ queryKey: keys.shuttle })
    qc.invalidateQueries({ queryKey: ['pallets'] })
  }
}

export function useLoadPallet() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: (input: LoadInput) =>
      api<OperationResult>('/api/operations/load/', { body: { ...input, quantity: Number(input.quantity) } }),
    // Refresh on failure too: a conflict usually means our map was stale.
    onSettled: invalidate,
  })
}

export function useUnloadPallet() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: (input: { location: string; pallet_id: number }) =>
      api<OperationResult>('/api/operations/unload/', { body: input }),
    onSettled: invalidate,
  })
}

export function useUserMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: keys.users })
  return {
    create: useMutation({
      mutationFn: (input: { username: string; password: string; role: string; first_name?: string; last_name?: string }) =>
        api<User>('/api/users/', { body: input }),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, ...patch }: { id: number; role?: string; is_active?: boolean }) =>
        api<User>(`/api/users/${id}/`, { method: 'PATCH', body: patch }),
      onSuccess: refresh,
    }),
    setPassword: useMutation({
      mutationFn: ({ id, password }: { id: number; password: string }) =>
        api<{ detail: string }>(`/api/users/${id}/set-password/`, { body: { password } }),
    }),
  }
}
