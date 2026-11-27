const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api/v1'
const TOKEN_KEY = 'shopatok.token'

export class ApiError extends Error {
  readonly status: number
  readonly errors: Record<string, string[]>

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }

  /** First message for a field, or the general message. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0]
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

type Query = Record<string, string | number | boolean | null | undefined>

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Query
  signal?: AbortSignal
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(API_URL.replace(/\/$/, '') + path)
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  })
  return url.toString()
}

export async function api<T>(path: string, { method = 'GET', body, query, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload: BodyInit | undefined
  let httpMethod = method

  if (body instanceof FormData) {
    // PHP only parses multipart bodies on POST, so spoof PATCH.
    if (method === 'PATCH') {
      body.set('_method', 'PATCH')
      httpMethod = 'POST'
    }
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), { method: httpMethod, headers, body: payload, signal })
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error
    throw new ApiError(0, "Can't reach Shopatok. Check your connection and try again.")
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event('shopatok:signed-out'))
    }
    throw new ApiError(response.status, data.message ?? 'Something went wrong. Please try again.', data.errors ?? {})
  }

  return data as T
}

/** Build multipart form data, expanding arrays as field[] / field[0][key]. */
export function toFormData(values: Record<string, unknown>): FormData {
  const form = new FormData()

  const append = (key: string, value: unknown) => {
    if (value === undefined || value === null) return
    if (value instanceof Blob) form.append(key, value)
    else if (Array.isArray(value)) value.forEach((item, index) =>
      item instanceof Blob || typeof item !== 'object' ? append(`${key}[]`, item) : append(`${key}[${index}]`, item))
    else if (typeof value === 'object') Object.entries(value).forEach(([k, v]) => append(`${key}[${k}]`, v))
    else if (typeof value === 'boolean') form.append(key, value ? '1' : '0')
    else form.append(key, String(value))
  }

  Object.entries(values).forEach(([key, value]) => append(key, value))
  return form
}
