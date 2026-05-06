import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
  )
}

/**
 * Supabase client instance
 * Used for all database queries and authentication
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)

/**
 * Helper: Get current user session
 */
export async function getCurrentUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

/**
 * Helper: Get current user profile with role
 */
export async function getCurrentProfile() {
  const user = await getCurrentUser()
  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }

  return profile
}

/**
 * Helper: Get creator profile for current user
 */
export async function getCurrentCreatorProfile() {
  const user = await getCurrentUser()
  if (!user) return null

  const { data: creatorProfile, error } = await supabase
    .from('creator_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (error) {
    console.error('Error fetching creator profile:', error)
    return null
  }

  return creatorProfile
}

/**
 * Helper: Check if user is authenticated
 */
export async function isAuthenticated() {
  const user = await getCurrentUser()
  return !!user
}

/**
 * Helper: Check if current user is a creator
 */
export async function isCreator() {
  const profile = await getCurrentProfile()
  return profile?.role === 'creator'
}

/**
 * Helper: Signup new user (buyer or creator)
 */
export async function signUpUser(
  email: string,
  password: string,
  fullName: string,
  role: 'buyer' | 'creator' = 'buyer'
) {
  // 1. Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/confirm`,
    },
  })

  if (authError) {
    throw new Error(`Signup failed: ${authError.message}`)
  }

  if (!authData.user?.id) {
    throw new Error('Signup failed: No user ID returned')
  }

  // 2. Create profile record
  const { error: profileError } = await supabase.from('profiles').insert({
    id: authData.user.id,
    email,
    full_name: fullName,
    role,
  })

  if (profileError) {
    // Clean up: delete auth user if profile creation fails
    await supabase.auth.admin.deleteUser(authData.user.id)
    throw new Error(`Profile creation failed: ${profileError.message}`)
  }

  return authData.user
}

/**
 * Helper: Login user
 */
export async function loginUser(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(`Login failed: ${error.message}`)
  }

  return data
}

/**
 * Helper: Logout user
 */
export async function logoutUser() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    throw new Error(`Logout failed: ${error.message}`)
  }
}

/**
 * Helper: Reset password
 */
export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
  })

  if (error) {
    throw new Error(`Password reset failed: ${error.message}`)
  }
}

/**
 * Helper: Update password after reset
 */
export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) {
    throw new Error(`Password update failed: ${error.message}`)
  }
}

/**
 * Helper: Create creator profile
 */
export async function createCreatorProfile(
  shopName: string,
  username: string,
  bio?: string,
  location?: string,
  bkashNumber?: string,
  bankAccount?: string
) {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('User not authenticated')
  }

  const { data, error } = await supabase.from('creator_profiles').insert({
    user_id: user.id,
    shop_name: shopName,
    username,
    bio,
    location,
    bkash_number: bkashNumber,
    bank_account: bankAccount,
  })

  if (error) {
    throw new Error(`Creator profile creation failed: ${error.message}`)
  }

  // Update user profile role to creator
  await supabase
    .from('profiles')
    .update({ role: 'creator' })
    .eq('id', user.id)

  return data
}

/**
 * Helper: Get username availability
 */
export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('creator_profiles')
    .select('id')
    .eq('username', username)
    .limit(1)

  if (error) {
    console.error('Error checking username:', error)
    return false
  }

  return data.length === 0
}

/**
 * Helper: Listen to auth state changes
 */
export function onAuthStateChange(callback: (user: any) => void) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (event, session) => {
    callback(session?.user || null)
  })

  return subscription
}

export default supabase
