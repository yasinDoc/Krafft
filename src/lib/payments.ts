import 'server-only'
import { after } from 'next/server'
import { sendAlert } from '@/lib/alerts'
import { createSession, newTranId, validatePayment } from '@/lib/sslcommerz'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendOrderEmails } from '@/lib/email'

/** Opens an SSLCommerz session for an order awaiting payment; returns the gateway URL. */
export async function beginOnlinePayment(orderId: string, buyerEmail: string) {
  const db = createAdminClient()
  const { data: order, error } = await db
    .from('orders')
    .select('id, order_number, total, status, shipping_name, shipping_phone, shipping_address, shipping_city, order_items(product_title, quantity)')
    .eq('id', orderId)
    .single()
  if (error || !order) throw new Error('Order not found.')

  const tranId = newTranId(order.order_number)
  const { error: startError } = await db.rpc('start_payment', { p_order: order.id, p_tran_id: tranId })
  if (startError) throw new Error(startError.message)

  const items = order.order_items as unknown as { product_title: string; quantity: number }[]
  return createSession({
    tranId,
    orderId: order.id,
    amount: Number(order.total),
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    productName: items.map((i) => i.product_title).join(', '),
    customer: {
      name: order.shipping_name,
      email: buyerEmail,
      phone: order.shipping_phone,
      address: order.shipping_address,
      city: order.shipping_city,
    },
  })
}

export type PaymentOutcome = { orderId: string | null; status: 'paid' | 'failed' | 'cancelled' }

/**
 * Handles a gateway callback/IPN. Validates with SSLCommerz, then applies the
 * result idempotently in the database. Safe to call multiple times.
 */
export async function handlePaymentCallback(
  kind: 'success' | 'fail' | 'cancel' | 'ipn',
  form: Record<string, string>,
): Promise<PaymentOutcome> {
  const db = createAdminClient()
  const tranId = form.tran_id ?? ''
  const { data: payment } = await db.from('payments').select('order_id, status').eq('tran_id', tranId).maybeSingle()
  const orderId = payment?.order_id ?? null
  if (!payment) return { orderId: null, status: 'failed' }

  const claimsSuccess = kind === 'success' || (kind === 'ipn' && ['VALID', 'VALIDATED'].includes(form.status ?? ''))
  if (claimsSuccess && form.val_id) {
    const v = await validatePayment(form.val_id)
    if (v.valid && v.tranId === tranId && v.currency === 'BDT') {
      const { data: order, error } = await db.rpc('confirm_payment', {
        p_tran_id: tranId,
        p_val_id: v.valId,
        p_amount: v.amount,
        p_card_type: v.cardType ?? '',
        p_raw: v.raw as never,
      })
      if (error) {
        // Money was taken but the order couldn't be confirmed — someone must look.
        console.error('[payments] confirm failed', tranId, error.message)
        after(() => sendAlert('Payment validated but not confirmed', { tran_id: tranId, order: orderId, error: error.message }))
        return { orderId, status: 'failed' }
      }
      if (order?.status === 'cancelled') {
        after(() => sendAlert('Payment received for an expired order — refund due', { tran_id: tranId, order: orderId }, { level: 'warning' }))
      }
      if (order?.status === 'confirmed') after(() => sendOrderEmails(order.id))
      if (v.highRisk) {
        after(() =>
          sendAlert(
            'High-risk online payment: check before the creator ships',
            { tran_id: tranId, order: orderId, reason: String(v.raw.risk_title ?? '') },
            { level: 'warning' },
          ),
        )
      }
      return { orderId, status: 'paid' }
    }
    console.warn('[payments] validation rejected', tranId, v.raw.status)
  }

  if (payment.status === 'paid') return { orderId, status: 'paid' }
  await db.rpc('fail_payment', { p_tran_id: tranId, p_raw: form as never })
  return { orderId, status: kind === 'cancel' ? 'cancelled' : 'failed' }
}
