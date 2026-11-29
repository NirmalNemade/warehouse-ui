export const API_BASE_URL = __API_BASE_URL__

const TOKEN_KEY = 'wms.token'

// sessionStorage: survives a reload but not closing the tab, and lets two tabs
// sign in as different roles side by side.
export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export type FieldErrors = Record<string, string[]>

/** An error the API returned, normalised into a message, an optional code and per-field errors. */
export class ApiError extends Error {
  status: number
  code?: string
  field?: string
  fieldErrors: FieldErrors

  constructor(status: number, message: string, opts: { code?: string; field?: string; fieldErrors?: FieldErrors } = {}) {
    super(message)
    this.status = status
    this.code = opts.code
    this.field = opts.field
    this.fieldErrors = opts.fieldErrors ?? {}
  }
}

let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object') {
    const data = body as Record<string, unknown>
    if (typeof data.detail === 'string') {
      const fieldErrors: FieldErrors = {}
      if (typeof data.field === 'string') fieldErrors[data.field] = [data.detail]
      return new ApiError(status, data.detail, {
        code: typeof data.code === 'string' ? data.code : undefined,
        field: typeof data.field === 'string' ? data.field : undefined,
        fieldErrors,
      })
    }
    // DRF field validation: { field: ["message", ...] }
    const fieldErrors: FieldErrors = {}
    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) fieldErrors[key] = value.map(String)
      else if (typeof value === 'string') fieldErrors[key] = [value]
    }
    if (Object.keys(fieldErrors).length) {
      const general = fieldErrors.non_field_errors?.[0]
      return new ApiError(status, general ?? 'Some fields need attention.', { code: 'validation', fieldErrors })
    }
  }
  if (status === 0) return new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  return new ApiError(status, `The server returned an error (${status}). Please try again.`)
}

export async function api<T>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (token && options.auth !== false) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? (options.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw toApiError(0, null)
  }

  if (response.status === 204) return undefined as T
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    if (response.status === 401 && options.auth !== false && token) onUnauthorized?.()
    throw toApiError(response.status, body)
  }
  return body as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong.'
}
