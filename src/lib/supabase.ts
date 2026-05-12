import { createClient, SupabaseClient, User } from '@supabase/supabase-js'
import { Database } from '@/types/database'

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

// Lazy getter — only throws if you actually call it without env vars set.
// Do NOT call getSupabaseClient() at module level (it runs during next build).
export function getSupabase(): SupabaseClient<Database> {
  return getSupabaseClient()
}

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
      creator:creator_profiles (
        username,
        shop_name
      )
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (error) throw error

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
  return data
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = getSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile() {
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

export async function getCurrentCreatorProfile() {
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

  const { error: profileError } = await supabase.from('profiles').insert({
    id: authData.user.id,
    email,
    full_name: fullName,
    role,
  })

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

  const { data, error } = await supabase.from('creator_profiles').insert({
    user_id: user.id,
    shop_name: shopName,
    username,
    bio,
    location,
    bkash_number: bkashNumber,
    bank_account: bankAccount,
  })

  if (error) throw new Error(`Creator profile creation failed: ${error.message}`)

  const { error: updateRoleError } = await supabase
    .from('profiles')
    .update({ role: 'creator' })
    .eq('id', user.id)

  if (updateRoleError) throw new Error(`Profile role update failed: ${updateRoleError.message}`)
  return data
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

// Named export for direct use (lazy — only instantiates when called)
export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_target, prop) {
    return (getSupabaseClient() as any)[prop]
  }
})

export default supabase