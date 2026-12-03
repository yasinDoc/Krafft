'use server'

import { revalidatePath } from 'next/cache'
import { getViewer } from '@/lib/auth'
import { userMessage, type ActionState } from '@/lib/errors'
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
