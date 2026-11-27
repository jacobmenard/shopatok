import * as SecureStore from 'expo-secure-store'

/**
 * Set EXPO_PUBLIC_API_URL in .env. On the Android emulator the host machine is
 * 10.0.2.2; on a real phone use your computer's LAN IP. Never ship localhost.
 */
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')
const TOKEN_KEY = 'shopatok.token'
const TIMEOUT_MS = 15_000

export class ApiError extends Error {
  readonly status: number
  readonly errors: Record<string, string[]>

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }

  field(name: string): string | undefined {
    return this.errors[name]?.[0]
  }

  /** Every validation message, flattened, for summary banners. */
  messages(): string[] {
    const all = Object.values(this.errors).flat()
    return all.length ? all : [this.message]
  }
}

let cachedToken: string | null | undefined
let onUnauthorized: (() => void) | null = null

export const tokenStore = {
  async get(): Promise<string | null> {
    if (cachedToken === undefined) cachedToken = await SecureStore.getItemAsync(TOKEN_KEY)
    return cachedToken
  },
  async set(token: string) {
    cachedToken = token
    await SecureStore.setItemAsync(TOKEN_KEY, token)
  },
  async clear() {
    cachedToken = null
    await SecureStore.deleteItemAsync(TOKEN_KEY)
  },
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

type Query = Record<string, string | number | boolean | null | undefined>

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Query
  signal?: AbortSignal
}

function buildUrl(path: string, query?: Query): string {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
  return `${API_URL}${path}${params.length ? `?${params.join('&')}` : ''}`
}

export async function api<T>(path: string, { method = 'GET', body, query, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = await tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  signal?.addEventListener('abort', () => controller.abort())

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), { method, headers, body: payload, signal: controller.signal })
  } catch {
    throw new ApiError(0, signal?.aborted ? 'Request cancelled.' : "Can't reach Shopatok. Check your connection and try again.")
  } finally {
    clearTimeout(timer)
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && token) {
      await tokenStore.clear()
      onUnauthorized?.()
    }
    throw new ApiError(response.status, data.message ?? 'Something went wrong. Please try again.', data.errors ?? {})
  }

  return data as T
}

/** A picked image, in the shape React Native's FormData accepts for file parts. */
export type UploadFile = { uri: string; name: string; type: string }

export function appendFile(form: FormData, key: string, file: UploadFile) {
  // React Native's FormData takes { uri, name, type } objects for files; the DOM types don't model that.
  form.append(key, file as unknown as Blob)
}
