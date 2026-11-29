export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

export interface User {
  id: number
  username: string
  first_name: string
  last_name: string
  role: Role
  is_active: boolean
  date_joined: string
  last_login: string | null
}

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string
  status: 'IN_STOCK' | 'UNLOADED'
  loaded_at: string
  unloaded_at: string | null
  loaded_by: string | null
  unloaded_by: string | null
}

export type LocationState = 'FREE' | 'OCCUPIED' | 'TRANSFER'

export interface Location {
  code: string
  column: string
  row: number
  is_transfer_point: boolean
  state: LocationState
  pallet: Pallet | null
}

export interface WarehouseMap {
  capacity: number
  occupied: number
  free: number
  server_time: string
  locations: Location[]
}

export interface Shuttle {
  identifier: string
  status: 'IDLE' | 'BUSY' | 'CHARGING' | 'MAINTENANCE' | 'OFFLINE'
  battery_percent: number
  last_task: string
  last_task_at: string | null
  updated_at: string
}

export interface Movement {
  id: number
  movement_type: 'LOAD' | 'UNLOAD'
  pallet_number: string
  product_name: string
  location: string
  performed_by: string | null
  created_at: string
}

export interface HistoryPoint {
  date: string
  occupied: number
  free: number
  capacity: number
  as_of: 'end_of_day' | 'now'
}

export interface Dashboard {
  capacity: number
  occupied: number
  free: number
  occupancy_percent: number
  total_quantity: number
  movements_today: { loads: number; unloads: number }
  history: HistoryPoint[]
  history_definition: string
  products: { product_name: string; pallets: number; quantity: number }[]
  oldest_pallets: Pallet[]
  recent_movements: Movement[]
}

export interface LoadInput {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number | string
  location: string
}

export interface OperationResult {
  detail: string
  pallet: Pallet
  capacity: number
  occupied: number
  free: number
}
