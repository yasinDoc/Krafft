import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { credentialsKey } from '@/lib/couriers/crypto'
import { rateLimit } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/** Launch-critical settings that must not be left at placeholder values in production. */
function productionConfigGaps() {
  if (process.env.VERCEL_ENV !== 'production') return []
  const required = [
    'NEXT_PUBLIC_SUPPORT_EMAIL',
    'NEXT_PUBLIC_SUPPORT_PHONE',
    'NEXT_PUBLIC_SITE_URL',
    'SSLCOMMERZ_STORE_ID',
    'RESEND_API_KEY',
    'CRON_SECRET',
    'CLOUDINARY_API_SECRET',
  ]
  const gaps = required.filter((k) => !process.env[k])
  if (process.env.SSLCOMMERZ_SANDBOX !== 'false') gaps.push('SSLCOMMERZ_SANDBOX (still sandbox)')
  // Optional, but a malformed key silently switches courier booking off.
  if (process.env.COURIER_CREDENTIALS_KEY && !credentialsKey()) gaps.push('COURIER_CREDENTIALS_KEY (not 32 bytes base64)')
  return gaps
}

/** Config details are only shown to callers holding CRON_SECRET (ops tooling). */
function isOperator(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  const given = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  return Boolean(secret) && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))
}

/** Uptime check: app is up, the database answers, and launch config is complete. */
export async function GET(request: NextRequest) {
  if (!isOperator(request) && !(await rateLimit('health'))) {
    return NextResponse.json({ status: 'rate_limited' }, { status: 429, headers: { 'Retry-After': '60' } })
  }
  const started = Date.now()
  try {
    const { error } = await createAdminClient().from('products').select('id', { head: true, count: 'exact' }).limit(1)
    if (error) throw error
    const missing = productionConfigGaps()
    return NextResponse.json(
      {
        status: missing.length ? 'degraded' : 'ok',
        db: 'ok',
        config: missing.length ? 'incomplete' : 'ok',
        ...(isOperator(request) ? { missingConfig: missing } : {}),
        ms: Date.now() - started,
      },
      { status: missing.length ? 503 : 200 },
    )
  } catch {
    return NextResponse.json({ status: 'degraded', db: 'error' }, { status: 503 })
  }
}
