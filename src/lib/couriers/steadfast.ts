import 'server-only'
import { courierFetch, safeMessage, toNumber } from './http'
import { normalizeStatus } from './status'
import { CourierError, type CourierClient, type SteadfastCredentials, type WebhookEvent } from './types'

/**
 * Steadfast Courier merchant API (official API doc, V1).
 *   Base:    https://portal.packzy.com/api/v1  (no sandbox: test with a real merchant account)
 *   Auth:    headers Api-Key, Secret-Key
 *   Create:  POST /create_order  { invoice, recipient_name, recipient_phone, recipient_address, cod_amount, note, item_description }
 *            → { status: 200, consignment: { consignment_id, tracking_code, status, ... } }
 *   Status:  GET  /status_by_cid/{consignment_id} → { status: 200, delivery_status }
 *   Balance: GET  /get_balance → { status: 200, current_balance }
 */
export const STEADFAST_BASE_URL = (process.env.STEADFAST_BASE_URL || 'https://portal.packzy.com/api/v1').replace(/\/$/, '')

type SteadfastBody = { status?: number; message?: string } & Record<string, unknown>

export function createSteadfastClient(creds: SteadfastCredentials): CourierClient {
  async function call(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}) {
    const json = await courierFetch<SteadfastBody>('steadfast', `${STEADFAST_BASE_URL}${path}`, {
      ...init,
      headers: { 'Api-Key': creds.apiKey, 'Secret-Key': creds.secretKey },
    })
    // Steadfast reports errors in the body as well as the HTTP status.
    if (json.status !== undefined && Number(json.status) !== 200) {
      throw new CourierError(safeMessage(json) ?? `Steadfast returned an error (${json.status}).`, 'steadfast', Number(json.status))
    }
    return json
  }

  return {
    id: 'steadfast',

    async verifyCredentials() {
      try {
        await call('/get_balance')
        return { ok: true, label: `Steadfast (…${creds.apiKey.slice(-4)})` }
      } catch (err) {
        return { ok: false, error: err instanceof CourierError ? err.message : 'Could not check the Steadfast account.' }
      }
    },

    async createParcel(req) {
      const json = await call('/create_order', {
        method: 'POST',
        body: {
          invoice: req.merchantOrderId,
          recipient_name: req.recipientName.slice(0, 100),
          recipient_phone: req.recipientPhone,
          recipient_address: req.recipientAddress.slice(0, 250),
          cod_amount: req.codAmount,
          item_description: req.itemDescription.slice(0, 250),
          total_lot: req.itemQuantity,
          note: req.note?.slice(0, 250) || undefined,
        },
      })
      const c = (json.consignment ?? {}) as Record<string, unknown>
      if (c.consignment_id === undefined || c.consignment_id === null) {
        throw new CourierError('Steadfast did not return a consignment ID. Check your Steadfast panel before trying again.', 'steadfast')
      }
      return {
        consignmentId: String(c.consignment_id),
        trackingCode: typeof c.tracking_code === 'string' ? c.tracking_code : null,
        rawStatus: typeof c.status === 'string' ? c.status : null,
        deliveryFee: null,
        raw: json,
      }
    },

    async getStatus(consignmentId) {
      const json = await call(`/status_by_cid/${encodeURIComponent(consignmentId)}`)
      const raw = typeof json.delivery_status === 'string' ? json.delivery_status : 'unknown'
      return { consignmentId, rawStatus: raw, status: normalizeStatus('steadfast', raw), raw: json }
    },
  }
}

/**
 * Parses a Steadfast webhook body. The caller verifies the bearer token first, and
 * re-fetches the status, so only the consignment ID is relied on.
 * Expected (merchant panel → Webhook): { notification_type, consignment_id, invoice, status, ... }.
 */
export function parseSteadfastWebhook(body: unknown): WebhookEvent {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const id = toNumber(b.consignment_id) ?? (typeof b.consignment_id === 'string' && b.consignment_id.trim() ? b.consignment_id : null)
  if (id === null) return null
  const raw = typeof b.status === 'string' ? b.status : typeof b.delivery_status === 'string' ? b.delivery_status : ''
  return { consignmentId: String(id).trim(), rawStatus: raw }
}
