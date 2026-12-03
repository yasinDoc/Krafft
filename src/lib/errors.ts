export type ActionState<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fields?: Record<string, string> }
  | null

type PgLikeError = { code?: string; message?: string; details?: string | null } | null | undefined

/** Error codes our SQL functions raise with user-safe messages. */
const USER_FACING_CODES = new Set(['P0001', 'P0002', '22023', '28000', '42501', '53400'])

/**
 * Turns a Supabase/Postgres error into a message safe to show users.
 * Business-rule errors raised by our SQL functions pass through; anything
 * else is logged and replaced with a generic message.
 */
export function userMessage(error: PgLikeError, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback
  if (error.code === '42501' && /row-level security|permission denied/i.test(error.message ?? '')) {
    return 'You are not allowed to do that.'
  }
  if (error.code && USER_FACING_CODES.has(error.code) && error.message) return error.message
  if (error.code === '23505') return 'That already exists.'
  if (error.code === '23514') return 'Some values are not allowed. Please check the form.'
  console.error('[supabase]', error.code, error.message, error.details)
  return fallback
}
