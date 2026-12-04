import 'server-only'
import { formatTk } from '@/lib/format'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Transactional SMS to buyers (order placed, item shipped). Off unless
 * SMS_API_KEY and SMS_SENDER_ID are set. Provider: BulkSMSBD
 * (https://bulksmsbd.net — approved sender ID required by BTRC).
 * Best-effort: failures are logged and never block the order.
 */
export function isSmsEnabled() {
  return Boolean(process.env.SMS_API_KEY && process.env.SMS_SENDER_ID)
}

/** 01XXXXXXXXX → 8801XXXXXXXXX (the format Bangladeshi gateways expect). */
export function toBdMsisdn(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`
  if (/^8801[3-9]\d{8}$/.test(digits)) return digits
  return null
}

export async function sendSms(phone: string, message: string) {
  if (!isSmsEnabled()) return false
  const number = toBdMsisdn(phone)
  if (!number) return false
  const url = new URL(process.env.SMS_API_URL || 'https://bulksmsbd.net/api/smsapi')
  url.search = new URLSearchParams({
    api_key: process.env.SMS_API_KEY!,
    type: 'text',
    number,
    senderid: process.env.SMS_SENDER_ID!,
    message: message.slice(0, 480),
  }).toString()
  try {
    const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(10_000), cache: 'no-store' })
    const body = (await res.json().catch(() => null)) as { response_code?: number; error_message?: string } | null
    // BulkSMSBD returns response_code 202 on success.
    if (!res.ok || (body?.response_code !== undefined && body.response_code !== 202)) {
      console.error('[sms] send failed', res.status, body?.response_code, body?.error_message)
      return false
    }
    return true
  } catch (err) {
    console.error('[sms] send error', err)
    return false
  }
}

export async function sendOrderSms(orderId: string, event: 'confirmed' | 'shipped', detail?: { courier?: string | null; tracking?: string | null }) {
  if (!isSmsEnabled()) return
  const { data: order } = await createAdminClient()
    .from('orders')
    .select('order_number, total, payment_method, shipping_phone')
    .eq('id', orderId)
    .maybeSingle()
  if (!order) return
  const message =
    event === 'confirmed'
      ? `Krafft: order ${order.order_number} confirmed. Total ${formatTk(order.total)}${order.payment_method === 'cod' ? ' (cash on delivery)' : ' (paid)'}. Each maker ships to you directly.`
      : `Krafft: part of order ${order.order_number} has shipped${detail?.courier ? ` via ${detail.courier}` : ''}${detail?.tracking ? `, tracking ${detail.tracking}` : ''}.`
  await sendSms(order.shipping_phone, message)
}
