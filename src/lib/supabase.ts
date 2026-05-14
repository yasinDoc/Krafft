import { createClient, SupabaseClient, User } from '@supabase/supabase-js'
import { Database } from '@/types/database'

type ProfileRow = Database['public']['Tables']['profiles']['Row']
type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
type CreatorProfileRow = Database['public']['Tables']['creator_profiles']['Row']
type CreatorProfileInsert = Database['public']['Tables']['creator_profiles']['Insert']
type OrderStatus = Database['public']['Tables']['orders']['Row']['status']

type OrderItemDetail = {
  id: string
  quantity: number
  price: number
  commission_amount: number
  creator_payout: number
  product: {
    id: string
    title: string
    description: string | null
    images: string[]
    category: Database['public']['Tables']['products']['Row']['category']
    creator: {
      username: string
      shop_name: string
      bio: string | null
      location: string | null
    }
  } | null
}

type OrderDetail = {
  id: string
  status: OrderStatus
  total_amount: number
  created_at: string
  buyer_id: string
  shipping_name?: string | null
  shipping_email?: string | null
  shipping_phone?: string | null
  shipping_address?: string | null
  shipping_city?: string | null
  order_items: OrderItemDetail[]
}

type ProductRow = {
  id: string
  title: string
  price: number
  images: string[]
  category: Database['public']['Tables']['products']['Row']['category']
  status: Database['public']['Tables']['products']['Row']['status']
  creator: {
    username: string
    shop_name: string
  } | null
}

type ProductDetailRow = {
  id: string
  creator_id: string
  title: string
  description: string | null
  price: number
  category: Database['public']['Tables']['products']['Row']['category']
  images: string[]
  stock: number
  status: Database['public']['Tables']['products']['Row']['status']
  created_at: string
  updated_at: string
  creator: {
    username: string
    shop_name: string
    bio: string | null
    location: string | null
  } | null
}

let supabaseClient: SupabaseClient<Database> | null = null

function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabaseClient) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local')
    }

    supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey)
  }

  return supabaseClient
}

export function getSupabase(): SupabaseClient<Database> {
  return getSupabaseClient()
}

export async function getProducts(): Promise<ProductRow[]> {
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
      creator:creator_profiles (
        username,
        shop_name
      )
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map(product => {
    const raw = product as unknown as {
      id: string
      title: string
      price: number
      images: string[]
      category: ProductRow['category']
      status: ProductRow['status']
      creator: ProductRow['creator'] | ProductRow['creator'][]
    }
    const creator = Array.isArray(raw.creator) ? raw.creator[0] ?? null : raw.creator
    return {
      id: raw.id,
      title: raw.title,
      price: raw.price,
      images: raw.images,
      category: raw.category,
      status: raw.status,
      creator,
    }
  })
}

export async function getProduct(id: string): Promise<ProductDetailRow> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      creator:creator_profiles!inner (
        username,
        shop_name,
        bio,
        location
      )
    `)
    .eq('id', id)
    .single()

  if (error) throw error

  const raw = data as unknown as {
    id: string
    creator_id: string
    title: string
    description: string | null
    price: number
    category: ProductDetailRow['category']
    images: string[]
    stock: number
    status: ProductDetailRow['status']
    created_at: string
    updated_at: string
    creator: ProductDetailRow['creator'] | ProductDetailRow['creator'][]
  }

  const creator = Array.isArray(raw.creator) ? raw.creator[0] ?? null : raw.creator

  return {
    id: raw.id,
    creator_id: raw.creator_id,
    title: raw.title,
    description: raw.description,
    price: raw.price,
    category: raw.category,
    images: raw.images,
    stock: raw.stock,
    status: raw.status,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    creator,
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
          creator:creator_profiles (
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

export async function getOrderById(orderId: string): Promise<OrderDetail> {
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
          creator:creator_profiles (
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
  return data as unknown as OrderDetail
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = getSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile(): Promise<ProfileRow | null> {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) { console.error('Error fetching profile:', error); return null }
  return profile
}

export async function getCurrentCreatorProfile(): Promise<CreatorProfileRow | null> {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  if (!user) return null

  const { data: creatorProfile, error } = await supabase
    .from('creator_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (error) { console.error('Error fetching creator profile:', error); return null }
  return creatorProfile
}

export async function isAuthenticated() {
  const user = await getCurrentUser()
  return !!user
}

export async function isCreator() {
  const profile = await getCurrentProfile()
  return profile?.role === 'creator'
}

export async function signUpUser(
  email: string,
  password: string,
  fullName: string,
  role: 'buyer' | 'creator' = 'buyer'
) {
  const supabase = getSupabaseClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/confirm`,
    },
  })

  if (authError) throw new Error(`Signup failed: ${authError.message}`)
  if (!authData.user?.id) throw new Error('Signup failed: No user ID returned')

  const profilePayload: ProfileInsert = {
    id: authData.user.id,
    email,
    full_name: fullName,
    role,
  }
const { error: profileError } = await (supabase as any)
  .from('profiles')
  .insert([profilePayload])


  if (profileError) throw new Error(`Profile creation failed: ${profileError.message}`)
  return authData.user
}

export async function loginUser(email: string, password: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Login failed: ${error.message}`)
  return data
}

export async function logoutUser() {
  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(`Logout failed: ${error.message}`)
}

export async function resetPassword(email: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
  })
  if (error) throw new Error(`Password reset failed: ${error.message}`)
}

export async function updatePassword(newPassword: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(`Password update failed: ${error.message}`)
}

export async function createCreatorProfile(
  shopName: string,
  username: string,
  bio?: string,
  location?: string,
  bkashNumber?: string,
  bankAccount?: string
) {
  const supabase = getSupabaseClient()
  const user = await getCurrentUser()
  if (!user) throw new Error('User not authenticated')

  const creatorPayload: CreatorProfileInsert = {
    user_id: user.id,
    shop_name: shopName,
    username,
    bio,
    location,
    bkash_number: bkashNumber,
    bank_account: bankAccount,
  }
const { data: creatorData, error: creatorError } = await (supabase as any)
    .from('creator_profiles')
    .insert([creatorPayload])

  if (creatorError) throw new Error(`Creator profile creation failed: ${creatorError.message}`)

  const { error: updateRoleError } = await (supabase as any)
    .from('profiles')
    .update({ role: 'creator' })
    .eq('id', user.id)

  if (updateRoleError) throw new Error(`Profile role update failed: ${updateRoleError.message}`)
  return creatorData
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('creator_profiles')
    .select('id')
    .eq('username', username)
    .limit(1)

  if (error) { console.error('Error checking username:', error); return false }
  return data.length === 0
}

export function onAuthStateChange(callback: (user: User | null) => void) {
  const supabase = getSupabaseClient()
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user || null)
  })
  return subscription
}

export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_target, prop) {
    return (getSupabaseClient() as any)[prop]
  }
})

export default supabase