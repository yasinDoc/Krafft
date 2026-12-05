import { randomBytes } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Spec: docs/features/COURIER_BOOKING.md §9. `fetch` is stubbed; no network.
// Do not import helpers from other test files (breaks CI).

const db = {
  shipment: null as null | { creator_id: string; status: string },
  rpc: vi.fn(),
}
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({ data: db.shipment, error: null }),
      }
      return chain
    },
    rpc: db.rpc,
  }),
}))
const account = { getStatus: vi.fn(), secret: 'a'.repeat(48) }
vi.mock('@/lib/couriers/accounts', () => ({
  loadCourierAccount: async () => ({ client: { id: 'steadfast', getStatus: account.getStatus }, webhookSecret: account.secret, label: 'x' }),
}))
vi.mock('@/lib/rate-limit', () => ({ rateLimit: async () => true }))
vi.mock('@/lib/email', () => ({ sendFulfillmentEmail: vi.fn(async () => {}) }))
vi.mock('next/server', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/server')>()), after: vi.fn() }))

const { codAmountFor } = await import('@/lib/couriers/cod')
const { normalizeStatus } = await import('@/lib/couriers/status')
const { decryptCredentials, encryptCredentials } = await import('@/lib/couriers/crypto')
const { safeMessage } = await import('@/lib/couriers/http')
const { createSteadfastClient, parseSteadfastWebhook } = await import('@/lib/couriers/steadfast')
const { createPathaoClient, parsePathaoWebhook, _resetPathaoCache } = await import('@/lib/couriers/pathao')
const { CourierError } = await import('@/lib/couriers/types')
const { NextRequest } = await import('next/server')
const { POST } = await import('@/app/api/couriers/[courier]/webhook/route')

const fetchMock = vi.fn()
const json = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('codAmountFor', () => {
  const items = [
    { subtotal: '950.00', shippingShare: '70.00', fulfillmentStatus: 'processing' },
    { subtotal: 300, shippingShare: 0, fulfillmentStatus: 'processing' },
  ]
  it('is 0 for sslcommerz (prepaid) orders', () => {
    expect(codAmountFor({ paymentMethod: 'sslcommerz', items })).toBe(0)
  })
  it('is the item subtotals + shipping share for COD', () => {
    expect(codAmountFor({ paymentMethod: 'cod', items })).toBe(1320)
    expect(codAmountFor({ paymentMethod: 'cod', items: [{ subtotal: 0.1, shippingShare: 0.2, fulfillmentStatus: 'processing' }] })).toBe(0.3)
  })
  it('ignores cancelled items', () => {
    expect(codAmountFor({ paymentMethod: 'cod', items: [...items, { subtotal: 500, shippingShare: 0, fulfillmentStatus: 'cancelled' }] })).toBe(1320)
  })
})

describe('normalizeStatus', () => {
  it('maps known Steadfast statuses', () => {
    expect(normalizeStatus('steadfast', 'in_review')).toBe('booked')
    expect(normalizeStatus('steadfast', ' Delivered ')).toBe('delivered')
    expect(normalizeStatus('steadfast', 'delivered_approval_pending')).toBe('in_transit') // not final yet
    expect(normalizeStatus('steadfast', 'partial_delivered')).toBe('partial_delivered')
    expect(normalizeStatus('steadfast', 'cancelled')).toBe('cancelled')
  })
  it('maps known Pathao statuses and webhook event names', () => {
    expect(normalizeStatus('pathao', 'Pickup_Requested')).toBe('booked')
    expect(normalizeStatus('pathao', 'In Transit')).toBe('in_transit')
    expect(normalizeStatus('pathao', 'order.delivered')).toBe('delivered')
    expect(normalizeStatus('pathao', 'order.partial-delivery')).toBe('partial_delivered')
    expect(normalizeStatus('pathao', 'Return')).toBe('returned')
  })
  it('returns unknown for unrecognised strings', () => {
    expect(normalizeStatus('steadfast', 'teleported')).toBe('unknown')
    expect(normalizeStatus('pathao', '')).toBe('unknown')
  })
})

describe('credentials crypto', () => {
  const key = randomBytes(32)
  const secret = { apiKey: 'live-key-123', secretKey: 'shh' }

  it('round-trips, with a fresh IV each time', () => {
    const a = encryptCredentials(secret, key)
    expect(a.startsWith('v1:')).toBe(true)
    expect(a).not.toContain('live-key-123')
    expect(encryptCredentials(secret, key)).not.toBe(a)
    expect(decryptCredentials(a, key)).toEqual(secret)
  })
  it('rejects a tampered ciphertext', () => {
    const stored = encryptCredentials(secret, key)
    const buf = Buffer.from(stored.slice(3), 'base64')
    buf[buf.length - 1]! ^= 1
    expect(() => decryptCredentials(`v1:${buf.toString('base64')}`, key)).toThrow('could not be decrypted')
    expect(() => decryptCredentials('v2:abc', key)).toThrow('Unsupported')
  })
  it('rejects a wrong key, without leaking the content', () => {
    const stored = encryptCredentials(secret, key)
    expect(() => decryptCredentials(stored, randomBytes(32))).toThrow(/^Stored credentials could not be decrypted\.$/)
  })
  it('uses COURIER_CREDENTIALS_KEY and refuses a short key', () => {
    vi.stubEnv('COURIER_CREDENTIALS_KEY', key.toString('base64'))
    expect(decryptCredentials(encryptCredentials(secret), key)).toEqual(secret)
    vi.stubEnv('COURIER_CREDENTIALS_KEY', randomBytes(16).toString('base64'))
    expect(() => encryptCredentials(secret)).toThrow(/COURIER_CREDENTIALS_KEY/)
  })
})

describe('steadfast client', () => {
  const client = createSteadfastClient({ apiKey: 'API-KEY-abcd', secretKey: 'SECRET-xyz' })
  const parcel = {
    merchantOrderId: 'KR-100001-1a2b3c4d',
    recipientName: 'Ayesha',
    recipientPhone: '01712345678',
    recipientAddress: 'House 12, Dhaka',
    codAmount: 1020,
    itemQuantity: 1,
    itemWeightKg: 0.5,
    itemDescription: 'Kantha cushion ×1',
  }

  it('sends auth headers and maps create_order response', async () => {
    fetchMock.mockResolvedValue(
      json({ status: 200, consignment: { consignment_id: 1424107, tracking_code: '15BAEB8A', status: 'in_review' } }),
    )
    await expect(client.createParcel(parcel)).resolves.toMatchObject({
      consignmentId: '1424107',
      trackingCode: '15BAEB8A',
      rawStatus: 'in_review',
    })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://portal.packzy.com/api/v1/create_order')
    expect(init.headers).toMatchObject({ 'Api-Key': 'API-KEY-abcd', 'Secret-Key': 'SECRET-xyz' })
    expect(JSON.parse(init.body)).toMatchObject({ invoice: 'KR-100001-1a2b3c4d', cod_amount: 1020, recipient_phone: '01712345678' })
  })

  it('checks the login with get_balance and labels the account by the last 4 characters', async () => {
    fetchMock.mockResolvedValue(json({ status: 200, current_balance: 0 }))
    await expect(client.verifyCredentials()).resolves.toEqual({ ok: true, label: 'Steadfast (…abcd)' })
    fetchMock.mockResolvedValue(json({ message: 'Unauthenticated.' }, 401))
    await expect(client.verifyCredentials()).resolves.toEqual({ ok: false, error: expect.stringMatching(/rejected the account/) })
  })

  it('reads and normalises the status', async () => {
    fetchMock.mockResolvedValue(json({ status: 200, delivery_status: 'delivered' }))
    await expect(client.getStatus('1424107')).resolves.toMatchObject({ rawStatus: 'delivered', status: 'delivered' })
    expect(fetchMock.mock.calls[0]![0]).toBe('https://portal.packzy.com/api/v1/status_by_cid/1424107')
  })

  it('throws a CourierError without leaking the response body or keys', async () => {
    fetchMock.mockResolvedValue(json({ status: 400, errors: { invoice: ['The invoice has already been taken.'] } }, 422))
    const err = await client.createParcel(parcel).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(CourierError)
    expect((err as Error).message).toBe('The invoice has already been taken.')

    fetchMock.mockResolvedValue(json({ message: '<html>Server Error SECRET-xyz token=abcdefabcdefabcdefabcdefabcdefabcdef</html>' }, 500))
    const err2 = (await client.createParcel(parcel).catch((e: unknown) => e)) as Error
    expect(err2.message).toBe('Steadfast returned an error (500).')
    expect(err2.message).not.toContain('SECRET')

    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    await expect(client.getStatus('1')).rejects.toThrow("Couldn't reach Steadfast")
  })

  it('parses webhook bodies for the consignment only', () => {
    expect(parseSteadfastWebhook({ notification_type: 'delivery_status', consignment_id: 1424107, status: 'Delivered' })).toEqual({
      consignmentId: '1424107',
      rawStatus: 'Delivered',
    })
    expect(parseSteadfastWebhook({ hello: 'world' })).toBeNull()
    expect(parseSteadfastWebhook('nope')).toBeNull()
  })
})

describe('pathao client', () => {
  const creds = { clientId: 'cid', clientSecret: 'csecret', username: 'shop@example.com', password: 'pw', storeId: '42' }
  beforeEach(() => _resetPathaoCache())

  const route = (handlers: Record<string, () => unknown>) =>
    fetchMock.mockImplementation(async (url: string) => {
      const path = new URL(url).pathname.replace('/aladdin/api/v1', '')
      const h = handlers[path]
      if (!h) return json({ message: 'Not found' }, 404)
      return json(h())
    })

  it('issues and caches a token', async () => {
    route({
      '/issue-token': () => ({ access_token: 'tok-1', expires_in: 3600 }),
      '/stores': () => ({ data: { data: [{ store_id: 42, store_name: 'Nakshi Ghor' }] } }),
    })
    const client = createPathaoClient(creds)
    await expect(client.verifyCredentials()).resolves.toEqual({ ok: true, label: 'Pathao (Nakshi Ghor)' })
    await client.listStores()
    const tokenCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/issue-token'))
    expect(tokenCalls).toHaveLength(1)
    expect(JSON.parse(tokenCalls[0]![1].body)).toMatchObject({ client_id: 'cid', username: 'shop@example.com', grant_type: 'password' })
    const storeCall = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/stores'))!
    expect(storeCall[1].headers.Authorization).toBe('Bearer tok-1')
  })

  it('explains a store ID that is not in the account', async () => {
    route({
      '/issue-token': () => ({ access_token: 'tok', expires_in: 3600 }),
      '/stores': () => ({ data: { data: [{ store_id: 7, store_name: 'Other' }] } }),
    })
    await expect(createPathaoClient(creds).verifyCredentials()).resolves.toEqual({
      ok: false,
      error: expect.stringContaining('Other (7)'),
    })
  })

  it('requires city and zone to create a parcel', async () => {
    const client = createPathaoClient(creds)
    await expect(
      client.createParcel({
        merchantOrderId: 'KR-1',
        recipientName: 'A',
        recipientPhone: '01712345678',
        recipientAddress: 'House 1, Dhaka',
        codAmount: 100,
        itemQuantity: 1,
        itemWeightKg: 0.5,
        itemDescription: 'x',
      }),
    ).rejects.toThrow('Choose the city and zone.')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('maps the create order response', async () => {
    let body: Record<string, unknown> = {}
    fetchMock.mockImplementation(async (url: string, init: { body?: string }) => {
      if (url.endsWith('/issue-token')) return json({ access_token: 'tok', expires_in: 3600 })
      body = JSON.parse(init.body ?? '{}')
      return json({ code: 200, data: { consignment_id: 'DL121224VS8TTJ', order_status: 'Pending', delivery_fee: 80 } })
    })
    const booking = await createPathaoClient(creds).createParcel({
      merchantOrderId: 'KR-100001-abc',
      recipientName: 'Ayesha',
      recipientPhone: '01712345678',
      recipientAddress: 'House 12, Dhaka',
      codAmount: 1020.5,
      itemQuantity: 2,
      itemWeightKg: 0.2,
      itemDescription: 'Kantha ×2',
      pathao: { cityId: 1, zoneId: 298 },
    })
    expect(booking).toMatchObject({ consignmentId: 'DL121224VS8TTJ', rawStatus: 'Pending', deliveryFee: 80 })
    expect(body).toMatchObject({
      store_id: 42,
      merchant_order_id: 'KR-100001-abc',
      recipient_city: 1,
      recipient_zone: 298,
      amount_to_collect: 1021,
      item_weight: 0.5, // Pathao's minimum
      delivery_type: 48,
      item_type: 2,
    })
  })

  it('parses webhook bodies', () => {
    expect(parsePathaoWebhook({ consignment_id: 'DL1', event: 'order.delivered' })).toEqual({ consignmentId: 'DL1', rawStatus: 'order.delivered' })
    expect(parsePathaoWebhook({ event: 'order.created' })).toBeNull()
  })
})

describe('safeMessage', () => {
  it('keeps short plain messages and drops anything token-like', () => {
    expect(safeMessage({ message: 'Invalid phone number.' })).toBe('Invalid phone number.')
    expect(safeMessage({ message: 'token abcdefabcdefabcdefabcdefabcdefabcdef' })).toBeNull()
    expect(safeMessage({ message: '{"a":1}' })).toBeNull()
    expect(safeMessage(null)).toBeNull()
  })
})

describe('courier webhook', () => {
  const send = (courier: string, body: unknown, headers: Record<string, string> = {}) =>
    POST(
      new NextRequest(`http://localhost/api/couriers/${courier}/webhook`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ courier }) },
    )
  const bearer = { authorization: `Bearer ${account.secret}` }

  beforeEach(() => {
    db.shipment = { creator_id: 'creator-1', status: 'in_transit' }
    db.rpc.mockReset().mockResolvedValue({ data: [{ status: 'delivered', changed: true, delivered_items: ['item-1'] }], error: null })
    account.getStatus.mockReset().mockResolvedValue({ consignmentId: '1424107', rawStatus: 'delivered', status: 'delivered', raw: {} })
  })

  it('404s for an unknown courier', async () => {
    expect((await send('dhl', {})).status).toBe(404)
  })

  it('rejects a missing or bad token/signature with 401', async () => {
    expect((await send('steadfast', { consignment_id: 1424107 })).status).toBe(401)
    expect((await send('steadfast', { consignment_id: 1424107 }, { authorization: 'Bearer wrong' })).status).toBe(401)
    expect((await send('pathao', { consignment_id: 'DL1' }, { 'x-pathao-signature': 'wrong' })).status).toBe(401)
    expect(account.getStatus).not.toHaveBeenCalled()
    expect(db.rpc).not.toHaveBeenCalled()
  })

  it('re-fetches status instead of trusting the body', async () => {
    account.getStatus.mockResolvedValue({ consignmentId: '1424107', rawStatus: 'hold', status: 'in_transit', raw: {} })
    db.rpc.mockResolvedValue({ data: [{ status: 'in_transit', changed: true, delivered_items: [] }], error: null })
    const res = await send('steadfast', { consignment_id: 1424107, status: 'delivered' }, bearer)
    expect(res.status).toBe(200)
    expect(account.getStatus).toHaveBeenCalledWith('1424107')
    expect(db.rpc).toHaveBeenCalledWith('apply_courier_status', expect.objectContaining({ p_status: 'in_transit', p_courier_status: 'hold' }))
  })

  it('accepts Pathao’s signature header', async () => {
    const res = await send('pathao', { consignment_id: '1424107', event: 'order.delivered' }, { 'x-pathao-signature': account.secret })
    expect(res.status).toBe(200)
    expect(db.rpc).toHaveBeenCalledWith('apply_courier_status', expect.objectContaining({ p_courier: 'pathao', p_status: 'delivered' }))
  })

  it('answers Pathao’s integration check', async () => {
    const res = await send('pathao', { event: 'webhook_integration' })
    expect(res.status).toBe(202)
    expect(res.headers.get('X-Pathao-Merchant-Webhook-Integration-Secret')).toBeTruthy()
  })

  it('returns 200 for an unknown consignment', async () => {
    db.shipment = null
    const res = await send('steadfast', { consignment_id: 999 }, bearer)
    expect(res.status).toBe(200)
    expect(account.getStatus).not.toHaveBeenCalled()
  })

  it('returns 500 so the courier retries when the courier API fails', async () => {
    account.getStatus.mockRejectedValue(new CourierError("Couldn't reach Steadfast.", 'steadfast'))
    expect((await send('steadfast', { consignment_id: 1424107 }, bearer)).status).toBe(500)
  })
})
