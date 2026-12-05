import 'server-only'
import { courierFetch, toNumber } from './http'
import { normalizeStatus } from './status'
import { CourierError, type CourierClient, type PathaoCredentials, type WebhookEvent } from './types'

/**
 * Pathao Courier merchant API (Aladdin). Field names follow Pathao's merchant API docs;
 * re-check them against the sandbox before going live (docs need a merchant login).
 *   Base:   PATHAO_BASE_URL (sandbox https://courier-api-sandbox.pathao.com, live https://api-hermes.pathao.com)
 *   Token:  POST /aladdin/api/v1/issue-token  { client_id, client_secret, username, password, grant_type: 'password' }
 *           → { access_token, refresh_token, expires_in }
 *   Stores: GET  /aladdin/api/v1/stores              → { data: { data: [{ store_id, store_name }] } }
 *   Cities: GET  /aladdin/api/v1/city-list           → { data: { data: [{ city_id, city_name }] } }
 *   Zones:  GET  /aladdin/api/v1/cities/{id}/zone-list → { data: { data: [{ zone_id, zone_name }] } }
 *   Create: POST /aladdin/api/v1/orders              → { data: { consignment_id, order_status, delivery_fee } }
 *   Status: GET  /aladdin/api/v1/orders/{id}/info    → { data: { consignment_id, order_status } }
 */
export const PATHAO_BASE_URL = (process.env.PATHAO_BASE_URL || 'https://courier-api-sandbox.pathao.com').replace(/\/$/, '')

export type PathaoPlace = { id: number; name: string }

export type PathaoClient = CourierClient & {
  listStores(): Promise<PathaoPlace[]>
  listCities(): Promise<PathaoPlace[]>
  listZones(cityId: number): Promise<PathaoPlace[]>
}

// Access tokens per merchant login, in this server instance only. Never logged.
const tokens = new Map<string, { token: string; expiresAt: number }>()
const REFRESH_EARLY_MS = 5 * 60 * 1000

// City and zone lists are the same for every merchant and rarely change.
const PLACES_TTL_MS = 24 * 60 * 60 * 1000
const places = new Map<string, { at: number; list: PathaoPlace[] }>()

/** Test hook. */
export function _resetPathaoCache() {
  tokens.clear()
  places.clear()
}

type Envelope = { data?: unknown; message?: string }

function list(json: Envelope, idKey: string, nameKey: string): PathaoPlace[] {
  const data = json.data as { data?: unknown } | unknown[] | undefined
  const rows = Array.isArray(data) ? data : Array.isArray((data as { data?: unknown })?.data) ? ((data as { data: unknown[] }).data) : []
  return rows
    .map((r) => {
      const row = r as Record<string, unknown>
      const id = toNumber(row[idKey])
      return id === null ? null : { id, name: String(row[nameKey] ?? id) }
    })
    .filter((p): p is PathaoPlace => p !== null)
}

export function createPathaoClient(creds: PathaoCredentials): PathaoClient {
  const cacheKey = `${PATHAO_BASE_URL}|${creds.clientId}|${creds.username}`

  async function token() {
    const cached = tokens.get(cacheKey)
    if (cached && cached.expiresAt - REFRESH_EARLY_MS > Date.now()) return cached.token
    const json = await courierFetch<Record<string, unknown>>('pathao', `${PATHAO_BASE_URL}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      body: {
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        username: creds.username,
        password: creds.password,
        grant_type: 'password',
      },
    })
    const access = typeof json.access_token === 'string' ? json.access_token : null
    if (!access) throw new CourierError('Pathao rejected the account details. Check them in Settings.', 'pathao')
    const ttl = (toNumber(json.expires_in) ?? 3600) * 1000
    tokens.set(cacheKey, { token: access, expiresAt: Date.now() + ttl })
    return access
  }

  async function call(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<Envelope> {
    const run = async () =>
      courierFetch<Envelope>('pathao', `${PATHAO_BASE_URL}/aladdin/api/v1${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${await token()}` },
      })
    try {
      return await run()
    } catch (err) {
      // A token revoked early: drop it and retry once with a fresh one.
      if (err instanceof CourierError && err.httpStatus === 401 && tokens.has(cacheKey)) {
        tokens.delete(cacheKey)
        return run()
      }
      throw err
    }
  }

  async function cachedPlaces(key: string, load: () => Promise<PathaoPlace[]>) {
    const hit = places.get(key)
    if (hit && Date.now() - hit.at < PLACES_TTL_MS) return hit.list
    const fresh = await load()
    if (fresh.length) places.set(key, { at: Date.now(), list: fresh })
    return fresh
  }

  const client: PathaoClient = {
    id: 'pathao',

    async verifyCredentials() {
      try {
        const stores = await client.listStores()
        const store = stores.find((s) => String(s.id) === String(creds.storeId))
        if (!store) {
          return {
            ok: false,
            error: stores.length
              ? `Store ID ${creds.storeId} isn't in this Pathao account. Your stores: ${stores.map((s) => `${s.name} (${s.id})`).join(', ')}.`
              : 'This Pathao account has no stores yet. Create one in the Pathao merchant panel first.',
          }
        }
        return { ok: true, label: `Pathao (${store.name.slice(0, 40)})` }
      } catch (err) {
        return { ok: false, error: err instanceof CourierError ? err.message : 'Could not check the Pathao account.' }
      }
    },

    async createParcel(req) {
      if (!req.pathao?.cityId || !req.pathao.zoneId) throw new CourierError('Choose the city and zone.', 'pathao')
      const json = await call('/orders', {
        method: 'POST',
        body: {
          store_id: Number(creds.storeId),
          merchant_order_id: req.merchantOrderId,
          recipient_name: req.recipientName.slice(0, 100),
          recipient_phone: req.recipientPhone,
          recipient_address: req.recipientAddress.slice(0, 220),
          recipient_city: req.pathao.cityId,
          recipient_zone: req.pathao.zoneId,
          ...(req.pathao.areaId ? { recipient_area: req.pathao.areaId } : {}),
          delivery_type: 48, // normal delivery (12 = on demand)
          item_type: 2, // parcel (1 = document)
          special_instruction: req.note?.slice(0, 250) || undefined,
          item_quantity: req.itemQuantity,
          item_weight: Math.min(Math.max(req.itemWeightKg, 0.5), 10),
          amount_to_collect: Math.round(req.codAmount),
          item_description: req.itemDescription.slice(0, 250),
        },
      })
      const d = (json.data ?? {}) as Record<string, unknown>
      if (d.consignment_id === undefined || d.consignment_id === null) {
        throw new CourierError('Pathao did not return a consignment ID. Check your Pathao panel before trying again.', 'pathao')
      }
      return {
        consignmentId: String(d.consignment_id),
        trackingCode: String(d.consignment_id),
        rawStatus: typeof d.order_status === 'string' ? d.order_status : null,
        deliveryFee: toNumber(d.delivery_fee),
        raw: json,
      }
    },

    async getStatus(consignmentId) {
      const json = await call(`/orders/${encodeURIComponent(consignmentId)}/info`)
      const d = (json.data ?? {}) as Record<string, unknown>
      const raw =
        typeof d.order_status_slug === 'string' && d.order_status_slug
          ? d.order_status_slug
          : typeof d.order_status === 'string'
            ? d.order_status
            : 'unknown'
      return { consignmentId, rawStatus: raw, status: normalizeStatus('pathao', raw), raw: json }
    },

    async listStores() {
      return list(await call('/stores'), 'store_id', 'store_name')
    },

    async listCities() {
      return cachedPlaces(`${PATHAO_BASE_URL}|cities`, async () => list(await call('/city-list'), 'city_id', 'city_name'))
    },

    async listZones(cityId) {
      return cachedPlaces(`${PATHAO_BASE_URL}|zones|${cityId}`, async () =>
        list(await call(`/cities/${encodeURIComponent(String(cityId))}/zone-list`), 'zone_id', 'zone_name'),
      )
    },
  }
  return client
}

/**
 * Pathao webhook: the caller checks the X-PATHAO-Signature header first, and re-fetches the
 * status, so only the consignment ID is relied on. Body: { consignment_id, event, ... }.
 */
export function parsePathaoWebhook(body: unknown): WebhookEvent {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const id = typeof b.consignment_id === 'string' || typeof b.consignment_id === 'number' ? String(b.consignment_id).trim() : ''
  if (!id) return null
  const raw = typeof b.event === 'string' ? b.event : typeof b.order_status === 'string' ? b.order_status : ''
  return { consignmentId: id, rawStatus: raw }
}

/** Pathao checks a new webhook URL by sending this event and expecting the integration header back. */
export function isPathaoIntegrationEvent(body: unknown) {
  return !!body && typeof body === 'object' && (body as Record<string, unknown>).event === 'webhook_integration'
}
