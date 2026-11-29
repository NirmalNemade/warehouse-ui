import type { Role } from '../api/types'

// Mirrors the API's permission classes. The API remains the source of truth.
export const can = {
  operateStock: (role?: Role) => role === 'ADMIN' || role === 'TECHNICIAN',
  viewDashboard: (role?: Role) => role === 'ADMIN' || role === 'AUDITOR',
  manageUsers: (role?: Role) => role === 'ADMIN',
}

export const roleLabel: Record<Role, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
}
