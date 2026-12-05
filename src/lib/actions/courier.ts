'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { getViewer } from '@/lib/auth'
import { sendAlert } from '@/lib/alerts'
import { courierName, loadCourierAccount } from '@/lib/couriers/accounts'
import { credentialsKey, encryptCredentials } from '@/lib/couriers/crypto'
import { getCourier, isCourierId } from '@/lib/couriers'
import type { PathaoClient, PathaoPlace } from '@/lib/couriers/pathao'
import { normalizeStatus } from '@/lib/couriers/status'
import { sendDeliveredEmails, syncShipmentStatus } from '@/lib/couriers/sync'
import { CourierError, type CourierCredentials, type CourierId, type ParcelRequest } from '@/lib/couriers/types'
import { sendFulfillmentEmail } from '@/lib/email'
import { userMessage, type ActionState } from '@/lib/errors'
import { RATE_LIMITED_MESSAGE, rateLimit } from '@/lib/rate-limit'
import { sendOrderSms } from '@/lib/sms'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Json } from '@/types/database'
import { bookShipmentSchema, courierAccountSchema, fieldErrors } from '@/lib/validation'

/**
 * Courier server actions. Spec: docs/features/COURIER_BOOKING.md
 * Courier tables are server-only, so these use the service-role client, always
 * scoped to the signed-in creator's id.
 */

const NOT_ENABLED = 'Courier booking isn’t switched on yet. Please contact Krafft support.'

async function creator() {
  const viewer = await getViewer()
  return viewer?.creator ? viewer : null
}

function revalidateOrders() {
  revalidatePath('/creator/orders')
  revalidatePath('/creator')
}

/** Connect (or replace) the creator's Steadfast/Pathao account. Checks the login with the courier first. */
export async function connectCourierAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await creator()
  if (!viewer) return { ok: false, error: 'Please sign in to your shop.' }
  if (!credentialsKey()) return { ok: false, error: NOT_ENABLED }
  if (!(await rateLimit('courier', viewer.id))) return { ok: false, error: RATE_LIMITED_MESSAGE }

  const parsed = courierAccountSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const d = parsed.data
  const account: CourierCredentials =
    d.courier === 'steadfast'
      ? { courier: 'steadfast', credentials: { apiKey: d.apiKey, secretKey: d.secretKey } }
      : {
          courier: 'pathao',
          credentials: { clientId: d.clientId, clientSecret: d.clientSecret, username: d.username, password: d.password, storeId: d.storeId },
        }

  const check = await getCourier(account).verifyCredentials()
  if (!check.ok) return { ok: false, error: check.error }

  const db = createAdminClient()
  // Keep the webhook secret when reconnecting, so the courier panel needn't change.
  const { data: existing } = await db
    .from('creator_courier_accounts')
    .select('webhook_secret')
    .eq('creator_id', viewer.id)
    .eq('courier', d.courier)
    .maybeSingle()
  const { error } = await db.from('creator_courier_accounts').upsert({
    creator_id: viewer.id,
    courier: d.courier,
    credentials: encryptCredentials(account.credentials),
    store_id: d.courier === 'pathao' ? d.storeId : null,
    label: check.label.slice(0, 80),
    webhook_secret: existing?.webhook_secret ?? randomBytes(24).toString('hex'),
  })
  if (error) return { ok: false, error: userMessage(error) }

  revalidatePath('/creator/settings')
  revalidateOrders()
  return { ok: true, message: `Connected ${check.label}.` }
}

/** Removes the creator's login for `courier`. Parcels already booked stay on record. */
export async function disconnectCourierAccount(courier: CourierId): Promise<ActionState> {
  const viewer = await creator()
  if (!viewer) return { ok: false, error: 'Please sign in to your shop.' }
  if (!isCourierId(courier)) return { ok: false, error: 'Unknown courier.' }
  const { error } = await createAdminClient()
    .from('creator_courier_accounts')
    .delete()
    .eq('creator_id', viewer.id)
    .eq('courier', courier)
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/creator/settings')
  revalidateOrders()
  return { ok: true, message: `${courierName(courier)} disconnected.` }
}

/** Book one parcel for all of the caller's items in `orderId` that are waiting to ship. */
export async function bookShipment(
  _prev: ActionState<{ consignmentId: string }>,
  formData: FormData,
): Promise<ActionState<{ consignmentId: string }>> {
  const viewer = await creator()
  if (!viewer) return { ok: false, error: 'Please sign in to your shop.' }
  if (!credentialsKey()) return { ok: false, error: NOT_ENABLED }
  if (!(await rateLimit('courier', viewer.id))) return { ok: false, error: RATE_LIMITED_MESSAGE }

  const parsed = bookShipmentSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const input = parsed.data
  const name = courierName(input.courier)
  if (input.courier === 'pathao' && (!input.cityId || !input.zoneId)) {
    return { ok: false, error: 'Choose the city and zone.', fields: { cityId: 'Required.', zoneId: 'Required.' } }
  }

  let account
  try {
    account = await loadCourierAccount(viewer.id, input.courier)
  } catch (err) {
    console.error('[bookShipment] account', err instanceof Error ? err.message : err)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
  if (!account) return { ok: false, error: `Connect your ${name} account in Settings first.` }

  const db = createAdminClient()
  // Reserves the (order, shop) slot, checks ownership and computes the COD amount.
  const { data: begun, error: beginError } = await db.rpc('begin_shipment', {
    p_order: input.orderId,
    p_creator: viewer.id,
    p_courier: input.courier,
  })
  const booking = begun?.[0]
  if (beginError || !booking) return { ok: false, error: userMessage(beginError) }
  const release = () => db.rpc('cancel_shipment_booking', { p_shipment: booking.shipment_id })

  const [{ data: order }, { data: items }] = await Promise.all([
    db.from('orders').select('shipping_name, shipping_phone, shipping_address, shipping_city, notes').eq('id', input.orderId).single(),
    db
      .from('order_items')
      .select('id, product_title, quantity')
      .eq('order_id', input.orderId)
      .eq('creator_id', viewer.id)
      .eq('fulfillment_status', 'processing'),
  ])
  if (!order || !items?.length) {
    await release()
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }

  const request: ParcelRequest = {
    merchantOrderId: `${booking.order_number}-${viewer.id.slice(0, 8)}`,
    recipientName: order.shipping_name,
    recipientPhone: order.shipping_phone,
    recipientAddress: `${order.shipping_address}, ${order.shipping_city}`,
    codAmount: Number(booking.cod_amount),
    itemQuantity: items.reduce((n, i) => n + i.quantity, 0),
    itemWeightKg: input.weightKg,
    itemDescription: items.map((i) => `${i.product_title} ×${i.quantity}`).join(', '),
    note: input.note ?? undefined,
    pathao: input.courier === 'pathao' ? { cityId: input.cityId!, zoneId: input.zoneId! } : undefined,
  }

  let parcel
  try {
    parcel = await account.client.createParcel(request)
  } catch (err) {
    await release()
    if (err instanceof CourierError) return { ok: false, error: err.message }
    console.error('[bookShipment] courier', input.courier, err instanceof Error ? err.message : err)
    return { ok: false, error: `Couldn't book with ${name}. Please try again.` }
  }

  const rawStatus = parcel.rawStatus ?? ''
  const { error: recordError } = await db.rpc('record_shipment', {
    p_shipment: booking.shipment_id,
    p_consignment: parcel.consignmentId,
    p_tracking: parcel.trackingCode,
    p_courier_status: rawStatus || null,
    p_status: rawStatus ? normalizeStatus(input.courier, rawStatus) : 'booked',
    p_delivery_fee: parcel.deliveryFee,
    p_raw: (parcel.raw ?? null) as Json,
  })
  if (recordError) {
    // The courier has the parcel but we couldn't save it. Don't release the slot
    // (that would allow a second booking); a person fixes it.
    console.error('[bookShipment] record failed', recordError.message)
    after(() =>
      sendAlert('Courier parcel booked but not recorded', {
        order: booking.order_number,
        courier: name,
        consignment: parcel.consignmentId,
        error: recordError.message,
      }),
    )
    return {
      ok: false,
      error: `${name} booked the parcel (consignment ${parcel.consignmentId}) but we couldn't save it. Krafft support has been alerted. Please don't book it again.`,
    }
  }

  const tracking = parcel.trackingCode ?? parcel.consignmentId
  after(async () => {
    for (const item of items) await sendFulfillmentEmail(item.id, 'shipped').catch(() => {})
    await sendOrderSms(input.orderId, 'shipped', { courier: name, tracking })
  })
  revalidateOrders()
  return { ok: true, message: `Booked with ${name}. Consignment ${parcel.consignmentId}.`, data: { consignmentId: parcel.consignmentId } }
}

/** Asks the courier for the latest status now (instead of waiting for the webhook or the daily sync). */
export async function refreshShipment(orderId: string): Promise<ActionState> {
  const viewer = await creator()
  if (!viewer) return { ok: false, error: 'Please sign in to your shop.' }
  if (!(await rateLimit('courier', viewer.id))) return { ok: false, error: RATE_LIMITED_MESSAGE }

  const db = createAdminClient()
  const { data: shipment } = await db
    .from('shipments')
    .select('courier, consignment_id, status')
    .eq('order_id', orderId)
    .eq('creator_id', viewer.id)
    .maybeSingle()
  if (!shipment?.consignment_id) return { ok: false, error: 'No booked parcel for this order.' }
  if (shipment.status === 'delivered') return { ok: true, message: 'Already delivered.' }

  try {
    const account = await loadCourierAccount(viewer.id, shipment.courier)
    if (!account) return { ok: false, error: `Reconnect your ${courierName(shipment.courier)} account in Settings to check this parcel.` }
    const result = await syncShipmentStatus(account.client, shipment.courier, shipment.consignment_id)
    if (result?.deliveredItems.length) after(() => sendDeliveredEmails(result.deliveredItems))
    revalidateOrders()
    return { ok: true, message: result?.status === 'delivered' ? 'Delivered. The order is updated.' : 'Status updated.' }
  } catch (err) {
    if (err instanceof CourierError) return { ok: false, error: err.message }
    console.error('[refreshShipment]', err instanceof Error ? err.message : err)
    return { ok: false, error: 'Couldn’t check the parcel right now. Please try again.' }
  }
}

async function pathaoClient(): Promise<PathaoClient | string> {
  const viewer = await creator()
  if (!viewer) return 'Please sign in to your shop.'
  if (!(await rateLimit('courier', viewer.id))) return RATE_LIMITED_MESSAGE
  try {
    const account = await loadCourierAccount(viewer.id, 'pathao')
    return account ? (account.client as PathaoClient) : 'Connect your Pathao account in Settings first.'
  } catch {
    return 'Something went wrong. Please try again.'
  }
}

/** Pathao city list for the booking dialog. */
export async function pathaoCities(): Promise<ActionState<PathaoPlace[]>> {
  const client = await pathaoClient()
  if (typeof client === 'string') return { ok: false, error: client }
  try {
    return { ok: true, data: await client.listCities() }
  } catch (err) {
    return { ok: false, error: err instanceof CourierError ? err.message : 'Couldn’t load Pathao cities.' }
  }
}

/** Pathao zones in one city. */
export async function pathaoZones(cityId: number): Promise<ActionState<PathaoPlace[]>> {
  if (!Number.isInteger(cityId) || cityId <= 0) return { ok: false, error: 'Choose a city.' }
  const client = await pathaoClient()
  if (typeof client === 'string') return { ok: false, error: client }
  try {
    return { ok: true, data: await client.listZones(cityId) }
  } catch (err) {
    return { ok: false, error: err instanceof CourierError ? err.message : 'Couldn’t load Pathao zones.' }
  }
}
