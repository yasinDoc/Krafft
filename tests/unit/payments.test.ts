/**
 * SSLCommerz integration (docs/PRODUCTION_READINESS.md P0-2).
 * The gateway, database and email are mocked; the decision logic is real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// ---- mocks -----------------------------------------------------------------
const env = {
  SSLCOMMERZ_STORE_ID: 'store123',
  SSLCOMMERZ_STORE_PASSWORD: 'store-pass',
  SSLCOMMERZ_SANDBOX: true,
}
vi.mock('@/lib/env', () => ({
  serverEnv: () => env,
  siteUrl: () => 'https://krafft.example',
}))

const afterCallbacks: (() => unknown)[] = []
vi.mock('next/server', () => ({ after: (fn: () => unknown) => afterCallbacks.push(fn) }))

const sendOrderEmails = vi.fn()
vi.mock('@/lib/email', () => ({ sendOrderEmails: (...a: unknown[]) => sendOrderEmails(...a) }))

type Payment = { order_id: string; status: string } | null
const db = {
  payment: null as Payment,
  rpc: vi.fn(),
}
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: db.payment }) }) }),
    }),
    rpc: (...a: unknown[]) => db.rpc(...a),
  }),
}))

const sendAlert = vi.fn()
vi.mock('@/lib/alerts', () => ({ sendAlert: (...a: unknown[]) => sendAlert(...a) }))

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

/** Runs everything scheduled with after() (emails, alerts). */
const flushAfter = async () => {
  for (const fn of afterCallbacks.splice(0)) await fn()
}

const json = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body })

// Imported after mocks are registered.
const { createSession, validatePayment, newTranId } = await import('@/lib/sslcommerz')
const { handlePaymentCallback } = await import('@/lib/payments')

beforeEach(() => {
  fetchMock.mockReset()
  db.rpc.mockReset()
  sendOrderEmails.mockReset()
  sendAlert.mockReset()
  afterCallbacks.length = 0
  db.payment = { order_id: 'order-1', status: 'unpaid' }
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const session = {
  tranId: 'KR-100001-ABCD1234',
  orderId: 'order-1',
  amount: 2070,
  itemCount: 2,
  productName: 'Kantha throw',
  customer: { name: 'Ayesha', email: 'a@example.com', phone: '01712345678', address: 'House 1, Road 2', city: 'Dhaka' },
}

describe('createSession', () => {
  it('sends the order to the sandbox gateway with our callback URLs and returns the gateway page', async () => {
    fetchMock.mockResolvedValue(json(200, { status: 'SUCCESS', GatewayPageURL: 'https://sandbox.sslcommerz.com/pay/x' }))
    await expect(createSession(session)).resolves.toBe('https://sandbox.sslcommerz.com/pay/x')

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://sandbox.sslcommerz.com/gwprocess/v4/api.php')
    const body = init.body as URLSearchParams
    expect(Object.fromEntries(body)).toMatchObject({
      store_id: 'store123',
      total_amount: '2070.00',
      currency: 'BDT',
      tran_id: 'KR-100001-ABCD1234',
      success_url: 'https://krafft.example/api/payments/sslcommerz/success',
      ipn_url: 'https://krafft.example/api/payments/sslcommerz/ipn',
      value_a: 'order-1',
    })
  })

  it('uses the live gateway when sandbox is off', async () => {
    env.SSLCOMMERZ_SANDBOX = false
    fetchMock.mockResolvedValue(json(200, { status: 'SUCCESS', GatewayPageURL: 'https://securepay.sslcommerz.com/x' }))
    await createSession(session)
    expect(fetchMock.mock.calls[0]![0]).toBe('https://securepay.sslcommerz.com/gwprocess/v4/api.php')
    env.SSLCOMMERZ_SANDBOX = true
  })

  it('throws a friendly error when the gateway refuses or times out', async () => {
    fetchMock.mockResolvedValue(json(200, { status: 'FAILED', failedreason: 'Store inactive' }))
    await expect(createSession(session)).rejects.toThrow(/Could not start the payment/)
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))
    await expect(createSession(session)).rejects.toThrow()
  })

  it('refuses to run without credentials', async () => {
    const saved = env.SSLCOMMERZ_STORE_ID
    env.SSLCOMMERZ_STORE_ID = ''
    await expect(createSession(session)).rejects.toThrow(/not configured/)
    env.SSLCOMMERZ_STORE_ID = saved
  })
})

describe('validatePayment', () => {
  it.each(['VALID', 'VALIDATED'])('accepts status %s', async (status) => {
    fetchMock.mockResolvedValue(json(200, { status, tran_id: 'T1', val_id: 'V1', amount: '2070.00', currency_type: 'BDT', card_type: 'BKASH-BKash' }))
    await expect(validatePayment('V1')).resolves.toMatchObject({ valid: true, tranId: 'T1', amount: 2070, currency: 'BDT' })
  })

  it.each(['INVALID_TRANSACTION', 'FAILED', ''])('rejects status %j', async (status) => {
    fetchMock.mockResolvedValue(json(200, { status, tran_id: 'T1' }))
    await expect(validatePayment('V1')).resolves.toMatchObject({ valid: false })
  })

  it('flags payments SSLCommerz marks as high risk', async () => {
    fetchMock.mockResolvedValue(json(200, { status: 'VALID', risk_level: '1', risk_title: 'Unusual card' }))
    await expect(validatePayment('V1')).resolves.toMatchObject({ valid: true, highRisk: true })
    fetchMock.mockResolvedValue(json(200, { status: 'VALID', risk_level: '0' }))
    await expect(validatePayment('V1')).resolves.toMatchObject({ highRisk: false })
  })

  it('calls the validator with our store credentials', async () => {
    fetchMock.mockResolvedValue(json(200, { status: 'VALID' }))
    await validatePayment('V 1')
    const url = new URL(String(fetchMock.mock.calls[0]![0]))
    expect(url.pathname).toBe('/validator/api/validationserverAPI.php')
    expect(url.searchParams.get('val_id')).toBe('V 1')
    expect(url.searchParams.get('store_id')).toBe('store123')
  })
})

describe('handlePaymentCallback', () => {
  const valid = (over: Record<string, unknown> = {}) =>
    fetchMock.mockResolvedValue(
      json(200, { status: 'VALID', tran_id: 'T1', val_id: 'V1', amount: '2070.00', currency_type: 'BDT', ...over }),
    )

  it('confirms a validated success and emails once the order is confirmed', async () => {
    valid()
    db.rpc.mockResolvedValue({ data: { id: 'order-1', status: 'confirmed' }, error: null })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'V1' })).resolves.toEqual({
      orderId: 'order-1',
      status: 'paid',
    })
    expect(db.rpc).toHaveBeenCalledWith('confirm_payment', expect.objectContaining({ p_tran_id: 'T1', p_amount: 2070 }))
    await flushAfter()
    expect(sendOrderEmails).toHaveBeenCalledWith('order-1')
    expect(sendAlert).not.toHaveBeenCalled()
  })

  it('accepts an IPN with VALID status the same way (idempotent on repeat)', async () => {
    valid()
    db.rpc.mockResolvedValue({ data: { id: 'order-1', status: 'confirmed' }, error: null })
    await handlePaymentCallback('ipn', { tran_id: 'T1', val_id: 'V1', status: 'VALID' })
    await handlePaymentCallback('ipn', { tran_id: 'T1', val_id: 'V1', status: 'VALID' })
    expect(db.rpc).toHaveBeenCalledTimes(2) // confirm_payment itself is idempotent (DB test)
  })

  it('never trusts a forged success: validation failure records a failed attempt', async () => {
    valid({ status: 'INVALID_TRANSACTION' })
    db.rpc.mockResolvedValue({ data: null, error: null })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'forged' })).resolves.toEqual({
      orderId: 'order-1',
      status: 'failed',
    })
    expect(db.rpc).toHaveBeenCalledWith('fail_payment', expect.objectContaining({ p_tran_id: 'T1' }))
    expect(db.rpc).not.toHaveBeenCalledWith('confirm_payment', expect.anything())
  })

  it('rejects a validation for a different transaction or currency', async () => {
    valid({ tran_id: 'OTHER' })
    db.rpc.mockResolvedValue({ data: null, error: null })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'V1' })).resolves.toMatchObject({ status: 'failed' })
    valid({ currency_type: 'USD' })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'V1' })).resolves.toMatchObject({ status: 'failed' })
    expect(db.rpc).not.toHaveBeenCalledWith('confirm_payment', expect.anything())
  })

  it('reports failure (no email) when the database rejects the amount', async () => {
    valid({ amount: '1.00' })
    db.rpc.mockResolvedValue({ data: null, error: { message: 'Amount mismatch for T1' } })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'V1' })).resolves.toMatchObject({ status: 'failed' })
    await flushAfter()
    expect(sendOrderEmails).not.toHaveBeenCalled()
    expect(sendAlert).toHaveBeenCalledWith('Payment validated but not confirmed', expect.objectContaining({ tran_id: 'T1' }))
  })

  it('does not email when a late payment lands on an expired (cancelled) order', async () => {
    valid()
    db.rpc.mockResolvedValue({ data: { id: 'order-1', status: 'cancelled' }, error: null })
    await expect(handlePaymentCallback('success', { tran_id: 'T1', val_id: 'V1' })).resolves.toMatchObject({ status: 'paid' })
    await flushAfter()
    expect(sendOrderEmails).not.toHaveBeenCalled()
    expect(sendAlert).toHaveBeenCalledWith(expect.stringMatching(/refund due/), expect.anything(), expect.anything())
  })

  it('handles fail and cancel without contacting the validator', async () => {
    db.rpc.mockResolvedValue({ data: null, error: null })
    await expect(handlePaymentCallback('fail', { tran_id: 'T1' })).resolves.toEqual({ orderId: 'order-1', status: 'failed' })
    await expect(handlePaymentCallback('cancel', { tran_id: 'T1' })).resolves.toEqual({ orderId: 'order-1', status: 'cancelled' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('a late "fail" never downgrades an already-paid order', async () => {
    db.payment = { order_id: 'order-1', status: 'paid' }
    await expect(handlePaymentCallback('fail', { tran_id: 'T1' })).resolves.toEqual({ orderId: 'order-1', status: 'paid' })
    expect(db.rpc).not.toHaveBeenCalled()
  })

  it('ignores unknown transactions', async () => {
    db.payment = null
    await expect(handlePaymentCallback('success', { tran_id: 'nope', val_id: 'V1' })).resolves.toEqual({
      orderId: null,
      status: 'failed',
    })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(db.rpc).not.toHaveBeenCalled()
  })
})

describe('newTranId', () => {
  it('is unique and tied to the order number', () => {
    const ids = new Set(Array.from({ length: 200 }, () => newTranId('KR-100001')))
    expect(ids.size).toBe(200)
    expect([...ids][0]).toMatch(/^KR-100001-[0-9A-F]{8}$/)
  })
})
