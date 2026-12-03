import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { publicEnv } from '@/lib/env'
import type { Database } from '@/types/database'

/**
 * Anonymous, cookie-less client for public catalog reads. Because it never
 * sees a user's session it is safe to cache its results across requests;
 * RLS still applies (anon role → only approved shops and live products).
 */
export function createPublicClient() {
  const env = publicEnv()
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
