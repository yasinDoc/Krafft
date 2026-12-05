'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth'
import { invalidateCatalog } from '@/lib/cache'
import { userMessage, type ActionState } from '@/lib/errors'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { accountSchema, fieldErrors } from '@/lib/validation'

export async function updateAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Please sign in.' }
  const parsed = accountSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq('id', viewer.id)
  if (error) return { ok: false, error: userMessage(error) }
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Saved.' }
}

/**
 * Self-service account deletion (privacy policy promise).
 * 1. prepare_account_deletion() cancels unshipped orders, closes the shop and
 *    scrubs personal data — or refuses if a paid order or unsettled balance exists.
 * 2. The auth user is soft-deleted so it can never sign in again, while order
 *    history (needed for accounting) keeps its foreign keys.
 */
export async function deleteAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Please sign in.' }
  if (String(formData.get('confirm') ?? '').trim() !== 'DELETE') {
    return { ok: false, error: 'Type DELETE to confirm.', fields: { confirm: 'Type DELETE to confirm.' } }
  }
  if (viewer.profile.role === 'admin') {
    return { ok: false, error: 'Admin accounts must be removed by another admin.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('prepare_account_deletion')
  if (error) return { ok: false, error: userMessage(error) }
  // Courier logins are the creator's own secrets: remove them with the account.
  await createAdminClient().from('creator_courier_accounts').delete().eq('creator_id', viewer.id)

  const { error: authError } = await createAdminClient().auth.admin.deleteUser(viewer.id, true)
  if (authError) {
    console.error('[deleteAccount] auth delete failed', authError.message)
    return { ok: false, error: 'Your data was removed but we could not close the login. Please contact support.' }
  }

  await supabase.auth.signOut()
  invalidateCatalog()
  revalidatePath('/', 'layout')
  redirect('/?account=deleted')
}
