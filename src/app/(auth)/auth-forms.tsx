'use client'

/**
 * Every form uses method="post": if someone submits before hydration, the
 * browser must never fall back to GET, which would put the password in the URL.
 *
 * Auth forms call Supabase Auth directly from the browser (not via server
 * actions) so Supabase's per-IP rate limits apply to each visitor, rather
 * than to our server's IP — which would lock everyone out at once under load.
 * The browser client stores the session in cookies the server reads.
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage, Input } from '@/components/ui/form'
import type { ActionState } from '@/lib/errors'
import { createClient } from '@/lib/supabase/client'
import { email as emailSchema, fieldErrors, loginSchema, password as passwordSchema, signupSchema } from '@/lib/validation'

type AuthError = { code?: string; status?: number; message: string }

function rateLimited(error: AuthError) {
  return error.status === 429 || error.code === 'over_request_rate_limit' || error.code === 'over_email_send_rate_limit'
}

/** Small form helper: validates, runs `submit`, tracks pending + result. */
function useAuthForm<T extends z.ZodType>(schema: T, submit: (data: z.infer<T>) => Promise<ActionState>) {
  const [state, setState] = useState<ActionState>(null)
  const [pending, start] = useTransition()
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) {
      setState({ ok: false, error: 'Please check the form.', fields: fieldErrors(parsed.error) })
      return
    }
    start(async () => {
      try {
        setState(await submit(parsed.data))
      } catch {
        setState({ ok: false, error: 'Network problem — please check your connection and try again.' })
      }
    })
  }
  const fields = state && !state.ok ? state.fields : undefined
  return { state, pending, onSubmit, fields }
}

function Submit({ pending, children, pendingText }: { pending: boolean; children: React.ReactNode; pendingText: string }) {
  return (
    <Button type="submit" className="w-full" disabled={pending} aria-busy={pending}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending ? pendingText : children}
    </Button>
  )
}

export function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const { state, pending, onSubmit, fields } = useAuthForm(loginSchema, async (data) => {
    const { error } = await createClient().auth.signInWithPassword(data)
    if (error) {
      if (error.code === 'email_not_confirmed')
        return { ok: false, error: 'Please confirm your email first — check your inbox for the link.' }
      if (rateLimited(error)) return { ok: false, error: 'Too many attempts. Please wait a few minutes and try again.' }
      return { ok: false, error: 'Incorrect email or password.' }
    }
    router.replace(next)
    router.refresh()
    return null
  })
  return (
    <form onSubmit={onSubmit} method="post" className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="Email" name="email" error={fields?.email}>
        <Input type="email" name="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label="Password" name="password" error={fields?.password}>
        <Input type="password" name="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm text-accent hover:underline">
          Forgot password?
        </Link>
      </div>
      <Submit pending={pending} pendingText="Signing in…">
        Sign in
      </Submit>
    </form>
  )
}

export function SignupForm({ next }: { next: string }) {
  const router = useRouter()
  const { state, pending, onSubmit, fields } = useAuthForm(signupSchema, async (data) => {
    const { data: result, error } = await createClient().auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: data.fullName },
        emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`,
      },
    })
    if (error) {
      if (error.code === 'weak_password') return { ok: false, error: error.message, fields: { password: error.message } }
      if (rateLimited(error)) return { ok: false, error: 'Too many sign-up attempts. Please try again later.' }
      if (error.code === 'user_already_exists')
        return { ok: false, error: 'An account with this email already exists. Try signing in.' }
      return { ok: false, error: 'Could not create your account. Please try again.' }
    }
    if (result.session) {
      // Email confirmation disabled → already signed in.
      router.replace(next)
      router.refresh()
      return null
    }
    return { ok: true, message: `We've sent a confirmation link to ${data.email}. Open it to activate your account.` }
  })
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form onSubmit={onSubmit} method="post" className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="fullName" error={fields?.fullName}>
        <Input name="fullName" autoComplete="name" required autoFocus />
      </Field>
      <Field label="Email" name="email" error={fields?.email}>
        <Input type="email" name="email" autoComplete="email" required />
      </Field>
      <Field label="Password" name="password" error={fields?.password} hint="At least 8 characters.">
        <Input type="password" name="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Submit pending={pending} pendingText="Creating account…">
        Create account
      </Submit>
      <p className="text-center text-xs text-muted">
        By creating an account you agree to our{' '}
        <Link href="/terms" className="underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  )
}

export function ForgotPasswordForm() {
  const { state, pending, onSubmit, fields } = useAuthForm(z.object({ email: emailSchema }), async (data) => {
    const { error } = await createClient().auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
    })
    if (error && rateLimited(error)) return { ok: false, error: 'Too many requests. Please try again later.' }
    // Same response whether or not the account exists (no user enumeration).
    return { ok: true, message: 'If an account exists for that email, a reset link is on its way.' }
  })
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form onSubmit={onSubmit} method="post" className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email" error={fields?.email}>
        <Input type="email" name="email" autoComplete="email" required autoFocus />
      </Field>
      <Submit pending={pending} pendingText="Sending…">
        Send reset link
      </Submit>
    </form>
  )
}

const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match.', path: ['confirm'] })

export function ResetPasswordForm() {
  const router = useRouter()
  const { state, pending, onSubmit, fields } = useAuthForm(resetSchema, async (data) => {
    const { error } = await createClient().auth.updateUser({ password: data.password })
    if (error) {
      if (error.code === 'same_password') return { ok: false, error: 'Choose a different password.' }
      if (error.status === 401 || error.code === 'session_not_found')
        return { ok: false, error: 'Your reset link has expired. Please request a new one.' }
      return { ok: false, error: error.message }
    }
    router.replace('/account?password=updated')
    router.refresh()
    return null
  })
  return (
    <form onSubmit={onSubmit} method="post" className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="New password" name="password" error={fields?.password} hint="At least 8 characters.">
        <Input type="password" name="password" autoComplete="new-password" minLength={8} required autoFocus />
      </Field>
      <Field label="Confirm password" name="confirm" error={fields?.confirm}>
        <Input type="password" name="confirm" autoComplete="new-password" required />
      </Field>
      <Submit pending={pending} pendingText="Saving…">
        Update password
      </Submit>
    </form>
  )
}
