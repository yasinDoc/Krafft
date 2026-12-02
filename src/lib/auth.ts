import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export type Viewer = {
  id: string
  email: string
  profile: Tables<'profiles'>
  creator: Tables<'creator_profiles'> | null
}

/** The signed-in user with profile and shop, or null. Deduped per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const id = data?.claims?.sub
  if (!id) return null

  const [{ data: profile }, { data: creator }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase.from('creator_profiles').select('*').eq('user_id', id).maybeSingle(),
  ])
  if (!profile) return null

  return { id, email: profile.email, profile, creator: creator ?? null }
})

export async function requireViewer(next = '/') {
  const viewer = await getViewer()
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`)
  return viewer
}

/** Requires a creator shop (any status). Sends others to onboarding. */
export async function requireCreator() {
  const viewer = await requireViewer('/creator')
  if (!viewer.creator) redirect('/creator/onboarding')
  return viewer as Viewer & { creator: Tables<'creator_profiles'> }
}

export async function requireAdmin() {
  const viewer = await requireViewer('/admin')
  if (viewer.profile.role !== 'admin') redirect('/')
  return viewer
}

export { safeNext } from '@/lib/redirect'
