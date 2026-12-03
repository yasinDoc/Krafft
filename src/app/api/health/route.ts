import { NextResponse } from 'next/server'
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
  return gaps
}

/** Uptime check: app is up and the database answers. */
export async function GET() {
  const started = Date.now()
  try {
    const { error } = await createAdminClient().from('products').select('id', { head: true, count: 'exact' }).limit(1)
    if (error) throw error
    const missing = productionConfigGaps()
    return NextResponse.json(
      { status: missing.length ? 'degraded' : 'ok', db: 'ok', missingConfig: missing, ms: Date.now() - started },
      { status: missing.length ? 503 : 200 },
    )
  } catch {
    return NextResponse.json({ status: 'degraded', db: 'error' }, { status: 503 })
  }
}
