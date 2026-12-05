/** Public parcel tracking pages (client-safe). */
export function trackingUrl(courier: string | null | undefined, code: string | null | undefined) {
  if (!code) return null
  if (courier?.toLowerCase() === 'steadfast') return `https://steadfast.com.bd/t/${encodeURIComponent(code)}`
  return null
}

/** Human labels for shipments.status. */
export const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  booking: 'Booking…',
  booked: 'Booked, waiting for pickup',
  in_transit: 'On the way',
  delivered: 'Delivered',
  partial_delivered: 'Partly delivered',
  returned: 'Returned to you',
  cancelled: 'Cancelled by the courier',
  unknown: 'Status not recognised',
}
