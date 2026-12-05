'use server'

import { invalidateCatalog } from '@/lib/cache'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getViewer } from '@/lib/auth'
import { signUpload } from '@/lib/cloudinary'
import { isOwnUpload } from '@/lib/image-ownership'
import { RATE_LIMITED_MESSAGE, rateLimit } from '@/lib/rate-limit'
import { sendFulfillmentEmail } from '@/lib/email'
import { userMessage, type ActionState } from '@/lib/errors'
import { sendOrderSms } from '@/lib/sms'
import { createClient } from '@/lib/supabase/server'
import {
  fieldErrors,
  fulfillmentSchema,
  payoutDetailsSchema,
  productSchema,
  shopSchema,
  shopUpdateSchema,
} from '@/lib/validation'

const cloudName = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || undefined

async function requireCreatorViewer() {
  const viewer = await getViewer()
  if (!viewer?.creator) throw new Error('Not a creator')
  return viewer
}

export async function getUploadSignature(kind: 'products' | 'shops') {
  const viewer = await getViewer()
  if (!viewer) return { ok: false as const, error: 'Please sign in.' }
  // Only shop owners may upload (products or shop photos) — no free image hosting for other accounts.
  if (!viewer.creator) return { ok: false as const, error: 'Create your shop first.' }
  if (!(await rateLimit('upload', viewer.id))) return { ok: false as const, error: RATE_LIMITED_MESSAGE }
  try {
    return { ok: true as const, data: signUpload(viewer.id, kind === 'shops' ? 'shops' : 'products') }
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Uploads unavailable.' }
  }
}

export async function createShop(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Please sign in.' }
  if (viewer.creator) redirect('/creator')

  const parsed = shopSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  if (formData.get('agree') !== 'on') return { ok: false, error: 'Please accept the seller agreement.', fields: { agree: 'Required.' } }

  const supabase = await createClient()
  const { error } = await supabase.from('creator_profiles').insert({
    user_id: viewer.id,
    shop_name: parsed.data.shopName,
    username: parsed.data.username,
    bio: parsed.data.bio ?? null,
    location: parsed.data.location ?? null,
  })
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'That username is taken.', fields: { username: 'That username is taken.' } }
    return { ok: false, error: userMessage(error) }
  }
  revalidatePath('/', 'layout')
  redirect('/creator?welcome=1')
}

export async function updateShop(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireCreatorViewer()
  const raw = Object.fromEntries(formData)
  const parsed = shopUpdateSchema.safeParse({
    ...raw,
    avatarUrl: raw.avatarUrl || null,
    bannerUrl: raw.bannerUrl || null,
  })
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  for (const [field, url] of [['avatarUrl', parsed.data.avatarUrl], ['bannerUrl', parsed.data.bannerUrl]] as const) {
    if (url && !isOwnUpload(url, { userId: viewer.id, kind: 'shops', cloudName: cloudName() })) {
      return { ok: false, error: 'Please upload that photo again.', fields: { [field]: 'Invalid image.' } }
    }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('creator_profiles')
    .update({
      shop_name: parsed.data.shopName,
      bio: parsed.data.bio ?? null,
      location: parsed.data.location ?? null,
      avatar_url: parsed.data.avatarUrl ?? null,
      banner_url: parsed.data.bannerUrl ?? null,
    })
    .eq('user_id', viewer.id)
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/creator', 'layout')
  revalidatePath(`/shop/${viewer.creator!.username}`)
  invalidateCatalog()
  return { ok: true, message: 'Shop updated.' }
}

export async function savePayoutDetails(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireCreatorViewer()
  const parsed = payoutDetailsSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }

  const supabase = await createClient()
  const { error } = await supabase.from('creator_payout_details').upsert({
    creator_id: viewer.id,
    method: parsed.data.method,
    account_name: parsed.data.accountName,
    account_number: parsed.data.accountNumber,
    bank_name: parsed.data.bankName ?? null,
    branch_name: parsed.data.branchName ?? null,
  })
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/creator/settings')
  return { ok: true, message: 'Payout details saved.' }
}

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireCreatorViewer()
  const productId = formData.get('productId')
  let images: unknown = []
  let imageAlts: unknown = []
  try {
    images = JSON.parse(String(formData.get('images') ?? '[]'))
    imageAlts = JSON.parse(String(formData.get('imageAlts') ?? '[]'))
  } catch {
    /* validated below */
  }
  const parsed = productSchema.safeParse({ ...Object.fromEntries(formData), images, imageAlts })
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  const p = parsed.data
  if (p.images.some((url) => !isOwnUpload(url, { userId: viewer.id, kind: 'products', cloudName: cloudName() }))) {
    return { ok: false, error: 'One of the photos is invalid — please upload it again.', fields: { images: 'Invalid photo.' } }
  }
  if (p.status === 'active' && p.images.length === 0) {
    return { ok: false, error: 'Add at least one photo before publishing.', fields: { images: 'Add at least one photo.' } }
  }

  const values = {
    title: p.title,
    description: p.description ?? null,
    price: p.price,
    category: p.category,
    stock: p.stock,
    status: p.status,
    images: p.images,
    // Keep descriptions aligned with photos (one per photo, '' when none).
    image_alts: p.images.map((_, i) => p.imageAlts[i] ?? ''),
  }

  const supabase = await createClient()
  let id: string
  if (typeof productId === 'string' && productId) {
    if (!z.uuid().safeParse(productId).success) return { ok: false, error: 'Product not found.' }
    const { data, error } = await supabase
      .from('products')
      .update(values)
      .eq('id', productId)
      .eq('creator_id', viewer.id)
      .select('id')
      .maybeSingle()
    if (error) return { ok: false, error: userMessage(error) }
    if (!data) return { ok: false, error: 'Product not found.' }
    id = data.id
  } else {
    const { data, error } = await supabase
      .from('products')
      .insert({ ...values, creator_id: viewer.id })
      .select('id')
      .single()
    if (error) return { ok: false, error: userMessage(error) }
    id = data.id
  }

  revalidatePath('/creator/products')
  revalidatePath(`/products/${id}`)
  revalidatePath('/products')
  invalidateCatalog()
  revalidatePath('/')
  redirect(`/creator/products?saved=${id}`)
}

export async function archiveProduct(productId: string): Promise<ActionState> {
  const viewer = await requireCreatorViewer()
  if (!z.uuid().safeParse(productId).success) return { ok: false, error: 'Product not found.' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('products')
    .update({ status: 'archived' })
    .eq('id', productId)
    .eq('creator_id', viewer.id)
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/creator/products')
  revalidatePath(`/products/${productId}`)
  invalidateCatalog()
  return { ok: true, message: 'Product archived.' }
}

export async function updateFulfillment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireCreatorViewer()
  const parsed = fulfillmentSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }
  if (parsed.data.status === 'shipped' && !parsed.data.courier) {
    return { ok: false, error: 'Choose the courier.', fields: { courier: 'Required.' } }
  }

  const supabase = await createClient()
  const { data: item, error } = await supabase.rpc('update_fulfillment', {
    p_item: parsed.data.itemId,
    p_status: parsed.data.status,
    p_courier: parsed.data.courier ?? null,
    p_tracking: parsed.data.tracking ?? null,
  })
  if (error) return { ok: false, error: userMessage(error) }
  if (item?.id) {
    const { id: itemId, order_id: orderId } = item
    const event = parsed.data.status
    after(() => sendFulfillmentEmail(itemId, event))
    if (event === 'shipped') {
      after(() => sendOrderSms(orderId, 'shipped', { courier: parsed.data.courier, tracking: parsed.data.tracking }))
    }
  }
  revalidatePath('/creator/orders')
  revalidatePath('/creator')
  return { ok: true, message: parsed.data.status === 'shipped' ? 'Marked as shipped.' : 'Marked as delivered.' }
}
