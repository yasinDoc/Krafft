'use server'

import { invalidateCatalog } from '@/lib/cache'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { adminMfaState, getViewer } from '@/lib/auth'
import { sendCreatorStatusEmail, sendFulfillmentEmail } from '@/lib/email'
import { userMessage, type ActionState } from '@/lib/errors'
import { createClient } from '@/lib/supabase/server'
import { creatorReviewSchema, fieldErrors, payoutSchema } from '@/lib/validation'

/** Every admin action re-checks the role; RLS enforces it again in the database. */
async function admin() {
  const viewer = await getViewer()
  if (viewer?.profile.role !== 'admin' || (await adminMfaState()) !== 'ok') throw new Error('Forbidden')
  return { viewer, supabase: await createClient() }
}

export async function reviewCreator(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await admin()
  const parsed = creatorReviewSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const { creatorId, status, commissionRate, note } = parsed.data

  const { data: before } = await supabase.from('creator_profiles').select('status').eq('user_id', creatorId).single()
  const { error } = await supabase
    .from('creator_profiles')
    .update({ status, commission_rate: commissionRate, review_note: note ?? null })
    .eq('user_id', creatorId)
  if (error) return { ok: false, error: userMessage(error) }

  if (before?.status !== status) after(() => sendCreatorStatusEmail(creatorId, status, note ?? null))
  revalidatePath('/admin/creators')
  revalidatePath('/', 'layout')
  invalidateCatalog()
  return { ok: true, message: 'Saved.' }
}

export async function adminSetProductStatus(productId: string, status: 'archived' | 'paused'): Promise<ActionState> {
  const { supabase } = await admin()
  if (!z.uuid().safeParse(productId).success) return { ok: false, error: 'Not found.' }
  const { error } = await supabase.from('products').update({ status }).eq('id', productId)
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/admin/products')
  revalidatePath(`/products/${productId}`)
  invalidateCatalog()
  return { ok: true, message: status === 'archived' ? 'Product removed from the marketplace.' : 'Product paused.' }
}

export async function adminCancelOrder(orderId: string): Promise<ActionState> {
  const { supabase } = await admin()
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: 'Not found.' }
  const { error } = await supabase.rpc('cancel_order', { p_order: orderId })
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/admin/orders')
  invalidateCatalog()
  return {
    ok: true,
    message: 'Order cancelled. If it was paid online, it now shows under "Needs refund" until you record the refund.',
  }
}

/** After sending the refund in the SSLCommerz merchant panel, record its reference here. */
export async function markRefunded(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await admin()
  const parsed = z
    .object({ orderId: z.uuid(), reference: z.string().trim().min(3, 'Enter the refund reference.').max(120) })
    .safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const { error } = await supabase.rpc('mark_refunded', { p_order: parsed.data.orderId, p_reference: parsed.data.reference })
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/admin/orders')
  revalidatePath('/admin')
  return { ok: true, message: 'Refund recorded.' }
}

export async function adminMarkDelivered(itemId: string): Promise<ActionState> {
  const { supabase } = await admin()
  if (!z.uuid().safeParse(itemId).success) return { ok: false, error: 'Not found.' }
  const { error } = await supabase.rpc('update_fulfillment', { p_item: itemId, p_status: 'delivered' })
  if (error) return { ok: false, error: userMessage(error) }
  after(() => sendFulfillmentEmail(itemId, 'delivered'))
  revalidatePath('/admin/orders')
  return { ok: true, message: 'Marked as delivered.' }
}

export async function recordPayout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, viewer } = await admin()
  const parsed = payoutSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const p = parsed.data

  const { data: balance, error: balError } = await supabase.rpc('creator_balance', { p_creator: p.creatorId })
  if (balError) return { ok: false, error: userMessage(balError) }
  const available = Number(balance?.[0]?.available ?? 0)
  // Payouts can't exceed what Krafft owes; collections can't exceed what the creator owes.
  const limit = p.kind === 'payout' ? available : -available
  if (p.amount > limit + 0.001) {
    const what = p.kind === 'payout' ? 'Krafft owes this creator' : 'this creator owes Krafft'
    return { ok: false, error: `Amount is more than ${what} (৳${Math.max(0, limit)}).`, fields: { amount: 'Too high.' } }
  }

  const { error } = await supabase.from('payouts').insert({
    creator_id: p.creatorId,
    kind: p.kind,
    amount: Math.round(p.amount * 100) / 100,
    method: p.method,
    reference: p.reference ?? null,
    note: p.note ?? null,
    status: 'completed',
    created_by: viewer.id,
    paid_at: new Date().toISOString(),
  })
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/admin/payouts')
  return { ok: true, message: p.kind === 'payout' ? 'Payout recorded.' : 'Collection recorded.' }
}
