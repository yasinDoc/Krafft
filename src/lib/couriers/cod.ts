/**
 * Cash the courier must collect for one creator's parcel.
 * Client-safe (no secrets) so the booking dialog can show the same number.
 *
 * Rules (docs/features/COURIER_BOOKING.md §2):
 *  - prepaid (sslcommerz) → 0
 *  - cod → that creator's non-cancelled item subtotals + their shipping_share
 *
 * place_order records a shop's whole delivery fee on its first item and 0 on the
 * rest, so summing shipping_share over the shop's items is correct either way.
 * The database computes the same amount in begin_shipment(); that is the one used.
 */
export function codAmountFor(input: {
  paymentMethod: 'cod' | 'sslcommerz'
  items: { subtotal: number | string; shippingShare: number | string; fulfillmentStatus: string }[]
}): number {
  if (input.paymentMethod !== 'cod') return 0
  const cents = input.items
    .filter((i) => i.fulfillmentStatus !== 'cancelled')
    .reduce((sum, i) => sum + Math.round(Number(i.subtotal) * 100) + Math.round(Number(i.shippingShare) * 100), 0)
  return cents / 100
}
