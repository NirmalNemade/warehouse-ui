import { expect, type APIRequestContext, type Page } from '@playwright/test'

export type DemoRole = 'admin' | 'auditor' | 'technician'

export const API_BASE_URL = (process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')

/** Credentials come only from the EVAL_* variables; nothing is hard-coded. */
export function credentials(role: DemoRole) {
  const prefix = `EVAL_${role.toUpperCase()}`
  const username = process.env[`${prefix}_USERNAME`]
  const password = process.env[`${prefix}_PASSWORD`]
  if (!username || !password) {
    throw new Error(`Set ${prefix}_USERNAME and ${prefix}_PASSWORD before running the tests.`)
  }
  return { username, password }
}

/** Unique, valid identifiers so repeated runs never collide with earlier data. */
export function uniqueId(prefix = 'E2E') {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`.toUpperCase()
}

export async function uiLogin(page: Page, role: DemoRole) {
  const { username, password } = credentials(role)
  await page.goto('/')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByTestId('current-user')).toContainText(username)
}

/** Thin API client used for test set-up, cross-session actions and clean-up. */
export class Api {
  private request: APIRequestContext
  private token: string

  constructor(request: APIRequestContext, token: string) {
    this.request = request
    this.token = token
  }

  static async login(request: APIRequestContext, role: DemoRole | { username: string; password: string }) {
    const body = typeof role === 'string' ? credentials(role) : role
    const res = await request.post(`${API_BASE_URL}/api/auth/login/`, { data: body })
    expect(res.status(), `API login for ${body.username}`).toBe(200)
    return new Api(request, (await res.json()).token)
  }

  private headers() {
    return { Authorization: `Bearer ${this.token}` }
  }

  get(path: string) {
    return this.request.get(`${API_BASE_URL}${path}`, { headers: this.headers() })
  }

  post(path: string, data: unknown) {
    return this.request.post(`${API_BASE_URL}${path}`, { headers: this.headers(), data })
  }

  async map() {
    const res = await this.get('/api/warehouse/')
    expect(res.ok()).toBeTruthy()
    return (await res.json()) as {
      occupied: number
      free: number
      locations: { code: string; state: string; pallet: { id: number; pallet_number: string } | null }[]
    }
  }

  async freeLocations(count = 1) {
    const free = (await this.map()).locations.filter((l) => l.state === 'FREE').map((l) => l.code)
    expect(free.length, 'test needs free storage locations').toBeGreaterThanOrEqual(count)
    // Pick from the end so tests rarely touch the same cells a person is likely using.
    return free.slice(-count).reverse()
  }

  async load(location: string, palletNumber = uniqueId('P')) {
    const res = await this.post('/api/operations/load/', {
      pallet_number: palletNumber,
      barcode: uniqueId('BC'),
      product_name: 'E2E test goods',
      quantity: 3,
      location,
    })
    expect(res.status(), await res.text()).toBe(201)
    return palletNumber
  }

  /** Clean-up: unload a location only if it still holds the pallet this test created. */
  async unloadIfHolds(location: string, palletNumber: string) {
    const cell = (await this.map()).locations.find((l) => l.code === location)
    if (cell?.pallet?.pallet_number === palletNumber) {
      await this.post('/api/operations/unload/', { location, pallet_id: cell.pallet.id })
    }
  }
}
