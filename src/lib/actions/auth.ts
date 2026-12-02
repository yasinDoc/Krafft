'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { safeNext } from '@/lib/auth'
import { siteUrl } from '@/lib/env'
import type { ActionState } from '@/lib/errors'
import { createClient } from '@/lib/supabase/server'
import { email, fieldErrors, loginSchema, password, signupSchema } from '@/lib/validation'

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    if (error.code === 'email_not_confirmed')
      return { ok: false, error: 'Please confirm your email first — check your inbox for the link.' }
    if (error.status === 429) return { ok: false, error: 'Too many attempts. Please wait a minute and try again.' }
    return { ok: false, error: 'Incorrect email or password.' }
  }

  revalidatePath('/', 'layout')
  redirect(safeNext(formData.get('next')))
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }

  const next = safeNext(formData.get('next'))
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  })

  if (error) {
    if (error.code === 'weak_password') return { ok: false, error: error.message, fields: { password: error.message } }
    if (error.status === 429) return { ok: false, error: 'Too many sign-up attempts. Please try again later.' }
    if (error.code === 'user_already_exists')
      return { ok: false, error: 'An account with this email already exists. Try signing in.' }
    console.error('[signUp]', error.code, error.message)
    return { ok: false, error: 'Could not create your account. Please try again.' }
  }

  // Email confirmation disabled → already signed in.
  if (data.session) {
    revalidatePath('/', 'layout')
    redirect(next)
  }

  return {
    ok: true,
    message: `We've sent a confirmation link to ${parsed.data.email}. Open it to activate your account.`,
  }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z.object({ email }).safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Enter a valid email address.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password`,
  })
  if (error && error.status === 429) return { ok: false, error: 'Too many requests. Please try again later.' }
  if (error) console.error('[resetPassword]', error.code, error.message)

  // Same response whether or not the account exists (no user enumeration).
  return { ok: true, message: 'If an account exists for that email, a reset link is on its way.' }
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: 'Passwords do not match.', path: ['confirm'] })
    .safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) }

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return { ok: false, error: 'Your reset link has expired. Please request a new one.' }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { ok: false, error: error.code === 'same_password' ? 'Choose a different password.' : error.message }

  redirect('/account?password=updated')
}
