import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { sendAlert } from '@/lib/alerts'
import { loadCourierAccount, type LoadedAccount } from '@/lib/couriers/accounts'
import { sendDeliveredEmails, syncShipmentStatus } from '@/lib/couriers/sync'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const BATCH = 50

/**
 * Backup for missed webhooks: re-checks the status of open shipments, least
 * recently checked first. Scheduled daily by vercel.json; creators can also
 * check one parcel at any time from /creator/orders.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16 ? process.env.CRON_SECRET : undefined
  const given = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = createAdminClient()
  const { data: open, error } = await db
    .from('shipments')
    .select('id, creator_id, courier, consignment_id')
    .in('status', ['booked', 'in_transit', 'unknown'])
    .not('consignment_id', 'is', null)
    .order('last_checked_at', { ascending: true, nullsFirst: true })
    .limit(BATCH)
  if (error) {
    console.error('[cron] sync-shipments query failed', error.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }

  const accounts = new Map<string, LoadedAccount | null>()
  let checked = 0
  let delivered = 0
  let skipped = 0
  const failures: string[] = []

  for (const s of open ?? []) {
    try {
      const key = `${s.creator_id}|${s.courier}`
      if (!accounts.has(key)) accounts.set(key, await loadCourierAccount(s.creator_id, s.courier))
      const account = accounts.get(key)
      if (!account) {
        skipped++ // the shop disconnected this courier
        await db.rpc('apply_courier_status', {
          p_courier: s.courier,
          p_consignment: s.consignment_id!,
          p_courier_status: null,
          p_status: 'unknown',
          p_raw: null,
        })
        continue
      }
      const result = await syncShipmentStatus(account.client, s.courier, s.consignment_id!)
      checked++
      if (result?.deliveredItems.length) {
        delivered++
        await sendDeliveredEmails(result.deliveredItems)
      }
    } catch (err) {
      failures.push(`${s.courier}:${s.consignment_id} ${err instanceof Error ? err.message.slice(0, 120) : 'error'}`)
    }
  }

  if (failures.length >= 5 || (failures.length && failures.length === (open?.length ?? 0))) {
    await sendAlert(
      'Courier status sync failing',
      { failed: failures.length, of: open?.length ?? 0, first: failures[0] },
      { level: 'warning', key: 'courier-sync' },
    )
  }
  return NextResponse.json({ checked, delivered, skipped, failed: failures.length })
}
