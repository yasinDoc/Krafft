/**
 * Display-side pricing. The database (place_order / shipping_fee_for) is the
 * source of truth; these constants MUST match supabase/migrations.
 * tests/unit/pricing.test.ts checks they stay in sync with the SQL.
 */
export const SHIPPING_AREAS = {
  inside_dhaka: { label: 'Inside Dhaka', fee: 70, eta: '1–3 days' },
  outside_dhaka: { label: 'Outside Dhaka', fee: 130, eta: '3–5 days' },
} as const

export type ShippingArea = keyof typeof SHIPPING_AREAS

export const DEFAULT_COMMISSION_RATE = 0.12
export const MAX_QTY_PER_ITEM = 20
export const PAYMENT_WINDOW_MINUTES = 30

/** One parcel per shop. */
export function shippingFee(area: ShippingArea, shopCount: number) {
  return SHIPPING_AREAS[area].fee * Math.max(0, shopCount)
}

export function cartTotals(
  lines: { price: number; quantity: number; creatorId: string }[],
  area: ShippingArea,
) {
  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.quantity, 0))
  const shops = new Set(lines.map((l) => l.creatorId)).size
  const shipping = shippingFee(area, shops)
  return { subtotal, shipping, total: round2(subtotal + shipping), shops }
}

export function round2(n: number) {
  return Math.round(n * 100) / 100
}
