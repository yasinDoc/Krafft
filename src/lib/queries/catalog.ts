import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { Enums } from '@/types/database'

export const PAGE_SIZE = 24

export type ProductCardData = {
  id: string
  title: string
  price: number
  images: string[]
  category: Enums<'product_category'>
  status: Enums<'product_status'>
  stock: number
  creator: { user_id: string; username: string; shop_name: string; location: string | null }
}

const CARD_SELECT =
  'id, title, price, images, category, status, stock, creator:creator_profiles!inner(user_id, username, shop_name, location)'

export type ProductSort = 'newest' | 'price_asc' | 'price_desc'

export async function listProducts(opts: {
  category?: Enums<'product_category'>
  q?: string
  sort?: ProductSort
  page?: number
  creatorId?: string
  limit?: number
}) {
  const supabase = await createClient()
  const limit = opts.limit ?? PAGE_SIZE
  const page = Math.max(1, opts.page ?? 1)

  let query = supabase
    .from('products')
    .select(CARD_SELECT, { count: 'exact' })
    .in('status', ['active', 'sold_out'])
    .eq('creator.status', 'approved')

  if (opts.category) query = query.eq('category', opts.category)
  if (opts.creatorId) query = query.eq('creator_id', opts.creatorId)
  if (opts.q) query = query.textSearch('search', opts.q, { type: 'websearch', config: 'simple' })

  switch (opts.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false })
      break
    default:
      // In-stock first, newest first.
      query = query.order('status', { ascending: true }).order('created_at', { ascending: false })
  }

  const { data, count, error } = await query.range((page - 1) * limit, page * limit - 1)
  if (error) throw error
  return { products: (data ?? []) as unknown as ProductCardData[], total: count ?? 0, page, pageSize: limit }
}

export const getProduct = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, title, description, price, images, category, status, stock, created_at, creator_id, creator:creator_profiles!inner(user_id, username, shop_name, location, bio, avatar_url, status)',
    )
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
})

export async function getProductReviews(productId: string) {
  const supabase = await createClient()
  const [{ data: reviews }, { data: rating }] = await Promise.all([
    supabase
      .from('public_reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase.from('product_ratings').select('average, count').eq('product_id', productId).maybeSingle(),
  ])
  return { reviews: reviews ?? [], rating: rating ?? null }
}

export const getShop = cache(async (username: string) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('creator_profiles')
    .select('user_id, username, shop_name, bio, location, avatar_url, banner_url, status, created_at')
    .eq('username', username.toLowerCase())
    .eq('status', 'approved')
    .maybeSingle()
  if (error) throw error
  return data
})

/** Current price/stock for cart lines. Only returns purchasable products. */
export async function getCartProducts(ids: string[]) {
  if (ids.length === 0) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select('id, title, price, images, stock, status, creator:creator_profiles!inner(user_id, shop_name, status)')
    .in('id', ids.slice(0, 50))
  if (error) throw error
  return (data ?? []).map((p) => {
    const creator = p.creator as unknown as { user_id: string; shop_name: string; status: string }
    return {
      id: p.id,
      title: p.title,
      price: Number(p.price),
      image: p.images[0] ?? null,
      stock: p.stock,
      available: p.status === 'active' && creator.status === 'approved' && p.stock > 0,
      creatorId: creator.user_id,
      shopName: creator.shop_name,
    }
  })
}
