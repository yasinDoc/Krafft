import 'server-only'
import { CourierError, type CourierId } from './types'

const TIMEOUT_MS = 15_000

/**
 * JSON request to a courier API. Throws CourierError with a message that is safe
 * to show the creator: never the response body, headers or credentials.
 */
export async function courierFetch<T = unknown>(
  courier: CourierId,
  url: string,
  init: { method?: 'GET' | 'POST'; headers?: Record<string, string>; body?: unknown } = {},
): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, {
      method: init.method ?? 'GET',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init.headers },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new CourierError(`Couldn't reach ${label(courier)}. Please try again in a minute.`, courier)
  }

  let json: unknown = null
  try {
    json = await res.json()
  } catch {
    /* handled below */
  }

  if (res.status === 401 || res.status === 403) {
    throw new CourierError(`${label(courier)} rejected the account details. Check them in Settings.`, courier, res.status)
  }
  if (res.status === 429) {
    throw new CourierError(`${label(courier)} is busy. Please try again in a minute.`, courier, res.status)
  }
  if (!res.ok || json === null || typeof json !== 'object') {
    // Validation messages from the courier are useful (e.g. "invalid phone"), but only short, plain ones.
    throw new CourierError(safeMessage(json) ?? `${label(courier)} returned an error (${res.status}).`, courier, res.status)
  }
  return json as T
}

function label(courier: CourierId) {
  return courier === 'steadfast' ? 'Steadfast' : 'Pathao'
}

/**
 * Pulls a short human message out of a courier error body, if it has one.
 * Only plain-text strings are used; anything that looks like a token or JSON is dropped.
 */
export function safeMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const candidates: unknown[] = [b.message]
  if (b.errors && typeof b.errors === 'object') {
    for (const v of Object.values(b.errors as Record<string, unknown>)) candidates.push(Array.isArray(v) ? v[0] : v)
  }
  for (const c of candidates) {
    if (typeof c === 'string') {
      const text = c.trim()
      if (text && text.length <= 160 && /^[\w\s.,'’:()/-]+$/.test(text) && !/[A-Za-z0-9]{32,}/.test(text)) return text
    }
  }
  return null
}

export function toNumber(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN
  return Number.isFinite(n) ? n : null
}
