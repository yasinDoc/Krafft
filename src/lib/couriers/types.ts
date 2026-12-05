/**
 * Courier integration types. Spec: docs/features/COURIER_BOOKING.md
 *
 * Each creator ships with their OWN courier merchant account, so every client
 * is constructed per creator from that creator's decrypted credentials.
 */

export const COURIER_IDS = ['steadfast', 'pathao'] as const
export type CourierId = (typeof COURIER_IDS)[number]

/** Display names. Match the manual-entry list in fulfillment-form.tsx. */
export const COURIER_LABELS: Record<CourierId, string> = {
  steadfast: 'Steadfast',
  pathao: 'Pathao',
}

export type SteadfastCredentials = {
  apiKey: string
  secretKey: string
}

export type PathaoCredentials = {
  clientId: string
  clientSecret: string
  username: string
  password: string
  storeId: string
}

export type CourierCredentials =
  | { courier: 'steadfast'; credentials: SteadfastCredentials }
  | { courier: 'pathao'; credentials: PathaoCredentials }

/** One parcel = all of one creator's items in one order. */
export type ParcelRequest = {
  /** Unique per merchant, e.g. `${orderNumber}-${creatorShortId}`. */
  merchantOrderId: string
  recipientName: string
  /** 01XXXXXXXXX */
  recipientPhone: string
  recipientAddress: string
  /** Cash to collect in BDT; 0 for prepaid (SSLCommerz) orders. See codAmountFor(). */
  codAmount: number
  itemQuantity: number
  /** kg; default 0.5 if the creator doesn't say. */
  itemWeightKg: number
  itemDescription: string
  note?: string
  /** Pathao only: numeric city/zone IDs chosen in the booking dialog. */
  pathao?: { cityId: number; zoneId: number; areaId?: number }
}

export type ParcelBooking = {
  consignmentId: string
  trackingCode: string | null
  /** Raw courier status at booking time. */
  rawStatus: string | null
  /** Delivery charge reported by the courier, if any. */
  deliveryFee: number | null
  /** Full response, stored in shipments.raw for support. Must not contain credentials. */
  raw: unknown
}

export type NormalizedStatus =
  | 'booked'
  | 'in_transit'
  | 'delivered'
  | 'partial_delivered'
  | 'returned'
  | 'cancelled'
  | 'unknown'

export type ParcelStatus = {
  consignmentId: string
  rawStatus: string
  status: NormalizedStatus
  raw: unknown
}

/**
 * Result of parsing an incoming webhook. `null` = not a status update we care about.
 * The status in the body is only a hint: the webhook re-fetches it from the courier.
 */
export type WebhookEvent = { consignmentId: string; rawStatus: string } | null

export interface CourierClient {
  readonly id: CourierId
  /** Cheap call used when the creator connects the account, to check that the credentials work. */
  verifyCredentials(): Promise<{ ok: true; label: string } | { ok: false; error: string }>
  createParcel(req: ParcelRequest): Promise<ParcelBooking>
  getStatus(consignmentId: string): Promise<ParcelStatus>
}

/** Thrown by clients. `message` must be safe to show the creator (no secrets, no raw bodies). */
export class CourierError extends Error {
  constructor(
    message: string,
    readonly courier: CourierId,
    readonly httpStatus?: number,
  ) {
    super(message)
    this.name = 'CourierError'
  }
}
