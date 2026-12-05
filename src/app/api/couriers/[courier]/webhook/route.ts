import { timingSafeEqual } from 'node:crypto'
import { after, NextResponse, type NextRequest } from 'next/server'
import { isCourierId } from '@/lib/couriers'
import { loadCourierAccount } from '@/lib/couriers/accounts'
import { isPathaoIntegrationEvent, parsePathaoWebhook } from '@/lib/couriers/pathao'
import { parseSteadfastWebhook } from '@/lib/couriers/steadfast'
import { sendDeliveredEmails, syncShipmentStatus } from '@/lib/couriers/sync'
import { CourierError } from '@/lib/couriers/types'
import { rateLimit } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * Pathao checks a new webhook URL by expecting this header back (value from Pathao's
 * merchant docs; override with PATHAO_WEBHOOK_INTEGRATION_SECRET if Pathao changes it).
 */
const PATHAO_INTEGRATION_HEADER = 'X-Pathao-Merchant-Webhook-Integration-Secret'
const PATHAO_INTEGRATION_SECRET = 'f3992ecc-59da-4cbe-a049-a13da2018d51'

function sameSecret(given: string, expected: string) {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

const ok = (body: Record<string, unknown> = { ok: true }) => NextResponse.json(body, { status: 200 })

/**
 * Courier status webhooks: POST /api/couriers/steadfast/webhook, /api/couriers/pathao/webhook
 * The creator pastes this URL and their Krafft webhook secret into the courier panel
 * (Steadfast: "Bearer" auth token; Pathao: webhook secret → X-PATHAO-Signature).
 *
 * The body is never trusted: the secret must match the shop that booked the parcel,
 * and the status is re-fetched from the courier's API with that shop's login.
 *   200 done or nothing to do (unknown consignment) · 401 bad secret · 500 our failure (courier retries)
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ courier: string }> }) {
  const { courier } = await ctx.params
  if (!isCourierId(courier)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!(await rateLimit('courier-webhook'))) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const body: unknown = await request.json().catch(() => null)

  if (courier === 'pathao' && isPathaoIntegrationEvent(body)) {
    return new NextResponse(null, {
      status: 202,
      headers: { [PATHAO_INTEGRATION_HEADER]: process.env.PATHAO_WEBHOOK_INTEGRATION_SECRET || PATHAO_INTEGRATION_SECRET },
    })
  }

  const given =
    courier === 'steadfast'
      ? (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
      : (request.headers.get('x-pathao-signature') ?? '').trim()
  if (!given) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const event = courier === 'steadfast' ? parseSteadfastWebhook(body) : parsePathaoWebhook(body)
  if (!event) return ok({ ok: true, ignored: 'not a parcel update' })

  try {
    const { data: shipment, error } = await createAdminClient()
      .from('shipments')
      .select('creator_id, status')
      .eq('courier', courier)
      .eq('consignment_id', event.consignmentId)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (!shipment) return ok({ ok: true, ignored: 'unknown consignment' })

    const account = await loadCourierAccount(shipment.creator_id, courier)
    if (!account || !sameSecret(given, account.webhookSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (shipment.status === 'delivered') return ok()

    const result = await syncShipmentStatus(account.client, courier, event.consignmentId)
    if (result?.deliveredItems.length) after(() => sendDeliveredEmails(result.deliveredItems))
    return ok({ ok: true, status: result?.status ?? null })
  } catch (err) {
    // The courier retries on 5xx. Log without the body (it holds the buyer's address).
    console.error('[courier webhook]', courier, err instanceof CourierError ? `${err.message} (${err.httpStatus ?? '-'})` : err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Temporary failure' }, { status: 500 })
  }
}
