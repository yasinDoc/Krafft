import type { CourierId, NormalizedStatus } from './types'

/**
 * Maps a courier's raw status string to a NormalizedStatus.
 * Only 'delivered' changes Krafft's fulfillment_status (spec §5). Unknown → 'unknown', never guessed.
 *
 * Keys are normalised: trimmed, lower-case, spaces/hyphens → underscores, and a
 * leading "order." (Pathao webhook event names) removed.
 */
const TABLES: Record<CourierId, Record<string, NormalizedStatus>> = {
  // Steadfast delivery_status values (official API doc, V1).
  steadfast: {
    pending: 'booked',
    in_review: 'booked',
    hold: 'in_transit',
    // "*_approval_pending" = the rider reported it, Steadfast hasn't confirmed yet. Not final.
    delivered_approval_pending: 'in_transit',
    partial_delivered_approval_pending: 'in_transit',
    cancelled_approval_pending: 'in_transit',
    unknown_approval_pending: 'in_transit',
    delivered: 'delivered',
    partial_delivered: 'partial_delivered',
    cancelled: 'cancelled',
    unknown: 'unknown',
  },
  // Pathao order_status / webhook event names. Verify against the merchant docs.
  pathao: {
    pending: 'booked',
    created: 'booked',
    updated: 'booked',
    pickup_requested: 'booked',
    assigned_for_pickup: 'booked',
    pickup_failed: 'booked',
    pickup_cancelled: 'cancelled',
    picked: 'in_transit',
    at_the_sorting_hub: 'in_transit',
    in_transit: 'in_transit',
    received_at_last_mile_hub: 'in_transit',
    assigned_for_delivery: 'in_transit',
    delivery_failed: 'in_transit', // a failed attempt; Pathao retries or returns it
    on_hold: 'in_transit',
    delivered: 'delivered',
    // Pathao moves delivered parcels on to invoicing; that still means delivered.
    payment_invoice: 'delivered',
    paid: 'delivered',
    partial_delivery: 'partial_delivered',
    partial_delivered: 'partial_delivered',
    return: 'returned',
    returned: 'returned',
    paid_return: 'returned',
  },
}

export function statusKey(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^order\./, '')
    .replace(/[\s-]+/g, '_')
}

export function normalizeStatus(courier: CourierId, raw: string): NormalizedStatus {
  return TABLES[courier][statusKey(raw)] ?? 'unknown'
}

/** Statuses where the parcel's journey is over; the sync cron stops checking them. */
export const FINAL_STATUSES: readonly NormalizedStatus[] = ['delivered', 'returned', 'cancelled']

/** Statuses the creator and admin should look at (not automated in v1). */
export const ATTENTION_STATUSES: readonly NormalizedStatus[] = ['partial_delivered', 'returned', 'cancelled']
