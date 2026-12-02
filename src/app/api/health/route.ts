import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/** Uptime check: app is up and the database answers. */
export async function GET() {
  const started = Date.now()
  try {
    const { error } = await createAdminClient().from('products').select('id', { head: true, count: 'exact' }).limit(1)
    if (error) throw error
    return NextResponse.json({ status: 'ok', db: 'ok', ms: Date.now() - started })
  } catch {
    return NextResponse.json({ status: 'degraded', db: 'error' }, { status: 503 })
  }
}
