import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { serverEnv } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * Cancels unpaid online orders past their 30-minute window and releases stock.
 * Scheduled by vercel.json (Vercel sends `Authorization: Bearer $CRON_SECRET`).
 */
export async function GET(request: NextRequest) {
  const secret = serverEnv().CRON_SECRET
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
  return NextResponse.json({ expired: data })
}
