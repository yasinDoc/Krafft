import { invalidateCatalog } from '@/lib/cache'
import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * Cancels unpaid online orders past their 30-minute window and releases stock.
 * Scheduled by vercel.json (Vercel sends `Authorization: Bearer $CRON_SECRET`).
 */
export async function GET(request: NextRequest) {
  // Read directly: auth must be checked before anything that could fail on config.
  const secret = process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16 ? process.env.CRON_SECRET : undefined
  const given = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await createAdminClient().rpc('expire_stale_orders')
  if (error) {
    console.error('[cron] expire_stale_orders failed', error.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
  if (data) invalidateCatalog() // released stock
  return NextResponse.json({ expired: data })
}
