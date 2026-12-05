import 'server-only'
import { serverEnv, siteUrl } from '@/lib/env'

/**
 * SSLCommerz (covers bKash, Nagad, Rocket, cards, net banking).
 * Docs: https://developer.sslcommerz.com/doc/v4/
 *
 * Callbacks (success/fail/cancel/IPN) are NEVER trusted on their own: every
 * result is re-checked with the Validation API before the order is touched.
 */

function config() {
  const env = serverEnv()
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
    throw new Error('Online payments are not configured (SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD).')
  }
  const base = env.SSLCOMMERZ_SANDBOX ? 'https://sandbox.sslcommerz.com' : 'https://securepay.sslcommerz.com'
  return { storeId: env.SSLCOMMERZ_STORE_ID, storePassword: env.SSLCOMMERZ_STORE_PASSWORD, base }
}

/** Reads the env directly: it renders in the footer on every page, so it must never throw. */
export function isOnlinePaymentEnabled() {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD)
}

export type SessionInput = {
  tranId: string
  orderId: string
  amount: number
  itemCount: number
  productName: string
  customer: { name: string; email: string; phone: string; address: string; city: string }
}

export async function createSession(input: SessionInput): Promise<string> {
  const { storeId, storePassword, base } = config()
  const callback = `${siteUrl()}/api/payments/sslcommerz`
  const body = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: input.amount.toFixed(2),
    currency: 'BDT',
    tran_id: input.tranId,
    success_url: `${callback}/success`,
    fail_url: `${callback}/fail`,
    cancel_url: `${callback}/cancel`,
    ipn_url: `${callback}/ipn`,
    shipping_method: 'Courier',
    num_of_item: String(input.itemCount),
    product_name: input.productName.slice(0, 250),
    product_category: 'Handmade',
    product_profile: 'physical-goods',
    cus_name: input.customer.name,
    cus_email: input.customer.email,
    cus_add1: input.customer.address.slice(0, 250),
    cus_city: input.customer.city,
    cus_country: 'Bangladesh',
    cus_phone: input.customer.phone,
    ship_name: input.customer.name,
    ship_add1: input.customer.address.slice(0, 250),
    ship_city: input.customer.city,
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
    value_a: input.orderId,
  })

  const res = await fetch(`${base}/gwprocess/v4/api.php`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  })
  const data = (await res.json().catch(() => null)) as { status?: string; GatewayPageURL?: string; failedreason?: string } | null
  if (!res.ok || data?.status !== 'SUCCESS' || !data.GatewayPageURL) {
    console.error('[sslcommerz] session failed', res.status, data?.failedreason)
    throw new Error('Could not start the payment. Please try again or choose cash on delivery.')
  }
  return data.GatewayPageURL
}

export type Validation = {
  valid: boolean
  tranId: string
  valId: string
  amount: number
  currency: string
  cardType: string | null
  /** SSLCommerz fraud screening: true when risk_level is 1 (they advise checking before shipping). */
  highRisk: boolean
  raw: Record<string, unknown>
}

/** Confirms a payment with SSLCommerz's server — the only trusted source. */
export async function validatePayment(valId: string): Promise<Validation> {
  const { storeId, storePassword, base } = config()
  const url = new URL(`${base}/validator/api/validationserverAPI.php`)
  url.search = new URLSearchParams({ val_id: valId, store_id: storeId, store_passwd: storePassword, format: 'json' }).toString()
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: 'no-store' })
  const raw = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>
  const status = String(raw.status ?? '')
  return {
    valid: res.ok && (status === 'VALID' || status === 'VALIDATED'),
    tranId: String(raw.tran_id ?? ''),
    valId: String(raw.val_id ?? valId),
    amount: Number(raw.amount ?? 0),
    currency: String(raw.currency_type ?? raw.currency ?? ''),
    cardType: raw.card_type ? String(raw.card_type) : null,
    highRisk: String(raw.risk_level ?? '0') === '1',
    raw,
  }
}

export function newTranId(orderNumber: string) {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
  return `${orderNumber}-${rand}`
}
