import 'server-only'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'

export type RateLimitRule = { limit: number; windowSeconds: number }

/** Limits per action. Generous for real shoppers, tight enough to stop scripts. */
export const RULES = {
  'cart-refresh': { limit: 60, windowSeconds: 60 },
  search: { limit: 40, windowSeconds: 60 },
  'place-order': { limit: 20, windowSeconds: 3600 },
  review: { limit: 10, windowSeconds: 3600 },
  upload: { limit: 60, windowSeconds: 600 },
  health: { limit: 60, windowSeconds: 60 },
  courier: { limit: 30, windowSeconds: 600 },
  'courier-webhook': { limit: 300, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>

export type RateLimitAction = keyof typeof RULES

/**
 * Client IP as seen by Vercel (x-real-ip / first x-forwarded-for hop).
 * Falls back to 'unknown' locally.
 */
export function clientIp(h: Headers) {
  const real = h.get('x-real-ip')?.trim()
  if (real) return real
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || 'unknown'
}

/** Identifiers are hashed so the table never stores raw IPs. */
export function rateKey(action: string, identifier: string) {
  const digest = createHash('sha256').update(identifier).digest('hex').slice(0, 32)
  return `${action}:${digest}`
}

/**
 * Records a hit and returns whether it is allowed. Keyed by user id when
 * given, otherwise by client IP. Fails OPEN: if the limiter itself errors,
 * the request goes through (and the error is logged) — availability wins.
 */
export async function rateLimit(action: RateLimitAction, userId?: string | null): Promise<boolean> {
  const rule = RULES[action]
  const identifier = userId ? `u:${userId}` : `ip:${clientIp(await headers())}`
  try {
    const { data, error } = await createAdminClient().rpc('hit_rate_limit', {
      p_key: rateKey(action, identifier),
      p_limit: rule.limit,
      p_window_seconds: rule.windowSeconds,
    })
    if (error) throw error
    return data !== false
  } catch (err) {
    console.error('[rate-limit] check failed, allowing', action, err instanceof Error ? err.message : err)
    return true
  }
}

export const RATE_LIMITED_MESSAGE = 'Too many requests. Please wait a minute and try again.'
