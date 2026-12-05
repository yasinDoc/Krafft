'use server'

import { invalidateCatalog } from '@/lib/cache'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { getViewer } from '@/lib/auth'
import { sendOrderEmails } from '@/lib/email'
import { userMessage, type ActionState } from '@/lib/errors'
import { beginOnlinePayment } from '@/lib/payments'
import { getCartProducts } from '@/lib/queries/catalog'
import { RATE_LIMITED_MESSAGE, rateLimit } from '@/lib/rate-limit'
import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import { createClient } from '@/lib/supabase/server'
import { checkoutSchema, fieldErrors, reviewSchema } from '@/lib/validation'

/** Fresh price/stock for the cart page. Read-only, public data. */
export async function refreshCart(ids: string[]) {
  const parsed = z.array(z.uuid()).max(50).safeParse(ids)
  if (!parsed.success) return []
  if (!(await rateLimit('cart-refresh'))) throw new Error(RATE_LIMITED_MESSAGE)
  return getCartProducts(parsed.data)
}

export async function placeOrder(
  _prev: ActionState<{ orderId: string; redirectUrl: string }>,
  formData: FormData,
): Promise<ActionState<{ orderId: string; redirectUrl: string }>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Please sign in to place your order.' }
  if (!(await rateLimit('place-order'))) return { ok: false, error: RATE_LIMITED_MESSAGE }

  let items: unknown
  try {
    items = JSON.parse(String(formData.get('items') ?? '[]'))
  } catch {
    return { ok: false, error: 'Your cart could not be read. Please refresh and try again.' }
  }

  const parsed = checkoutSchema.safeParse({ ...Object.fromEntries(formData), items })
  if (!parsed.success) return { ok: false, error: 'Please check your details.', fields: fieldErrors(parsed.error) }
  const input = parsed.data

  if (input.paymentMethod === 'sslcommerz' && !isOnlinePaymentEnabled()) {
    return { ok: false, error: 'Online payment is temporarily unavailable. Please choose cash on delivery.' }
  }

  const supabase = await createClient()
  const { data: order, error } = await supabase.rpc('place_order', {
    p_items: input.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    p_shipping: {
      name: input.name,
      phone: input.phone,
      address: input.address,
      city: input.city,
      area: input.area,
      notes: input.notes ?? null,
    },
    p_payment_method: input.paymentMethod,
  })
  if (error || !order) return { ok: false, error: userMessage(error, 'We could not place your order. Please try again.') }

  // Remember the phone for next time (best effort).
  if (!viewer.profile.phone) {
    await supabase.from('profiles').update({ phone: input.phone }).eq('id', viewer.id)
  }

  revalidatePath('/orders')
  invalidateCatalog() // stock changed

  if (input.paymentMethod === 'cod') {
    after(() => sendOrderEmails(order.id))
    return { ok: true, data: { orderId: order.id, redirectUrl: `/orders/${order.id}?placed=1` } }
  }

  try {
    const gatewayUrl = await beginOnlinePayment(order.id, viewer.email)
    return { ok: true, data: { orderId: order.id, redirectUrl: gatewayUrl } }
  } catch (err) {
    console.error('[placeOrder] payment init failed', err)
    // The order exists and stock is reserved; the buyer can retry from the order page.
    return { ok: true, data: { orderId: order.id, redirectUrl: `/orders/${order.id}?payment=error` } }
  }
}

export async function payOrder(orderId: string): Promise<ActionState<{ redirectUrl: string }>> {
  const viewer = await getViewer()
  if (!viewer || !z.uuid().safeParse(orderId).success) return { ok: false, error: 'Order not found.' }
  if (!isOnlinePaymentEnabled()) return { ok: false, error: 'Online payment is temporarily unavailable. Please try again later.' }
  if (!(await rateLimit('place-order', viewer.id))) return { ok: false, error: RATE_LIMITED_MESSAGE }

  // RLS: the buyer can only read their own order.
  const supabase = await createClient()
  const { data: order } = await supabase.from('orders').select('id, status, payment_method').eq('id', orderId).maybeSingle()
  if (!order) return { ok: false, error: 'Order not found.' }
  if (order.status !== 'pending_payment' || order.payment_method !== 'sslcommerz') {
    return { ok: false, error: 'This order is not awaiting payment.' }
  }
  try {
    return { ok: true, data: { redirectUrl: await beginOnlinePayment(order.id, viewer.email) } }
  } catch (err) {
    console.error('[payOrder] payment init failed', err instanceof Error ? err.message : err)
    return { ok: false, error: 'Could not start the payment. Please try again in a minute.' }
  }
}

export async function cancelOrder(orderId: string): Promise<ActionState> {
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: 'Order not found.' }
  const supabase = await createClient()
  const { error } = await supabase.rpc('cancel_order', { p_order: orderId })
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath(`/orders/${orderId}`)
  revalidatePath('/orders')
  invalidateCatalog() // stock released
  return { ok: true, message: 'Your order has been cancelled.' }
}

export async function submitReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Please sign in.' }
  if (!(await rateLimit('review', viewer.id))) return { ok: false, error: RATE_LIMITED_MESSAGE }
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please choose a rating.', fields: fieldErrors(parsed.error) }

  const supabase = await createClient()
  const { error } = await supabase.from('reviews').upsert(
    {
      product_id: parsed.data.productId,
      buyer_id: viewer.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment ?? null,
    },
    { onConflict: 'product_id,buyer_id' },
  )
  if (error) {
    return {
      ok: false,
      error: /row-level security/.test(error.message)
        ? 'You can review a product once it has been delivered to you.'
        : userMessage(error),
    }
  }
  revalidatePath(`/products/${parsed.data.productId}`)
  invalidateCatalog()
  return { ok: true, message: 'Thanks for your review!' }
}
