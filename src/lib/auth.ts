import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { safeNext } from '@/lib/redirect'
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

/**
 * Admins must have passed two-factor sign-in (authenticator app) this session.
 * The database enforces the same rule (is_admin() requires aal2).
 */
export async function requireAdmin(nextOverride?: string) {
  // The admin layout can't see the URL; the proxy passes it as x-pathname.
  const requested = (await headers()).get('x-pathname') ?? ''
  const next = nextOverride ?? (requested.startsWith('/admin') ? safeNext(requested, '/admin') : '/admin')
  const viewer = await requireViewer(next)
  if (viewer.profile.role !== 'admin') redirect('/')
  const mfa = await adminMfaState()
  if (mfa !== 'ok') redirect(`/mfa${mfa === 'setup' ? '/setup' : ''}?next=${encodeURIComponent(next)}`)
  return viewer
}

/** 'ok' = two-factor session; 'verify' = has an app, must enter a code; 'setup' = no app yet. */
export async function adminMfaState(): Promise<'ok' | 'verify' | 'setup'> {
  const supabase = await createClient()
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (data?.currentLevel === 'aal2') return 'ok'
  return data?.nextLevel === 'aal2' ? 'verify' : 'setup'
}

export { safeNext } from '@/lib/redirect'
