// src/lib/supabase.ts
import { createClient, SupabaseClient } from '@supabase/supabase-js'

let supabaseClient: SupabaseClient | null = null

function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Supabase environment variables not configured')
    }

    supabaseClient = createClient(supabaseUrl, supabaseAnonKey)
  }

  return supabaseClient
}

// Helper functions for common queries
export async function getProducts() {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      title,
      price,
      images,
      category,
      status,
      creator:profiles!products_creator_id_fkey (
        username,
        shop_name
      )
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) throw error

  // Transform the data to match our Product interface
  return data?.map(product => ({
    ...product,
    creator: Array.isArray(product.creator) ? product.creator[0] : product.creator
  })) || []
}

export async function getProduct(id: string) {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      creator:profiles!products_creator_id_fkey (
        username,
        shop_name,
        bio,
        location
      )
    `)
    .eq('id', id)
    .single()

  if (error) throw error

  // Transform the data to match our interface
  return {
    ...data,
    creator: Array.isArray(data.creator) ? data.creator[0] : data.creator
  }
}

export async function getCreatorByUsername(username: string) {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      username,
      shop_name,
      bio,
      location,
      avatar_url,
      banner_url,
      created_at
    `)
    .eq('username', username)
    .single()

  if (error) throw error
  return data
}

export async function getCreatorProducts(creatorId: string) {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      title,
      price,
      images,
      category,
      status,
      created_at
    `)
    .eq('creator_id', creatorId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function getBuyerOrders(buyerId: string) {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('orders')
    .select(`
      id,
      status,
      total_amount,
      created_at,
      order_items (
        id,
        quantity,
        price,
        commission_amount,
        creator_payout,
        product:products (
          id,
          title,
          images,
          creator:profiles!products_creator_id_fkey (
            username,
            shop_name
          )
        )
      )
    `)
    .eq('buyer_id', buyerId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function getOrderById(orderId: string) {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('orders')
    .select(`
      id,
      status,
      total_amount,
      created_at,
      buyer_id,
      shipping_name,
      shipping_email,
      shipping_phone,
      shipping_address,
      shipping_city,
      order_items (
        id,
        quantity,
        price,
        commission_amount,
        creator_payout,
        product:products (
          id,
          title,
          description,
          images,
          category,
          creator:profiles!products_creator_id_fkey (
            username,
            shop_name,
            bio,
            location
          )
        )
      )
    `)
    .eq('id', orderId)
    .single()

  if (error) throw error
  return data
}