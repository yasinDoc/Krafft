import 'server-only'
import { sendFulfillmentEmail } from '@/lib/email'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Json, ShipmentStatus } from '@/types/database'
import type { CourierClient, CourierId } from './types'

export type SyncResult = { status: ShipmentStatus; changed: boolean; deliveredItems: string[] } | null

/**
 * Asks the courier for a parcel's current status and applies it (idempotent).
 * Never trusts a status from a webhook body: this always re-fetches.
 * Returns null if Krafft has no such shipment. Callers send the delivered emails
 * (sendDeliveredEmails) with after(), so the courier gets a fast response.
 */
export async function syncShipmentStatus(client: CourierClient, courier: CourierId, consignmentId: string): Promise<SyncResult> {
  const status = await client.getStatus(consignmentId)
  const { data, error } = await createAdminClient().rpc('apply_courier_status', {
    p_courier: courier,
    p_consignment: consignmentId,
    p_courier_status: status.rawStatus,
    p_status: status.status,
    p_raw: (status.raw ?? null) as Json,
  })
  if (error) throw new Error(`apply_courier_status failed: ${error.message}`)
  const row = data?.[0]
  if (!row) return null
  if (status.status === 'unknown') console.warn('[couriers] unmapped status', courier, status.rawStatus)
  return { status: row.status, changed: row.changed, deliveredItems: row.delivered_items ?? [] }
}

/** Best-effort: a failed email never undoes a delivery. */
export async function sendDeliveredEmails(itemIds: string[]) {
  for (const itemId of itemIds) await sendFulfillmentEmail(itemId, 'delivered').catch(() => {})
}
