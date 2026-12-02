'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Field, FormMessage, Input, SubmitButton } from '@/components/ui/form'
import { requestPasswordReset, signIn, signUp, updatePassword } from '@/lib/actions/auth'

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(signIn, null)
  const fields = state && !state.ok ? state.fields : undefined
  return (
    <form action={action} className="space-y-5" noValidate>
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
      <SubmitButton className="w-full" pendingText="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  )
}

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useActionState(signUp, null)
  const fields = state && !state.ok ? state.fields : undefined
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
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
      <SubmitButton className="w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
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
  const [state, action] = useActionState(requestPasswordReset, null)
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email">
        <Input type="email" name="email" autoComplete="email" required autoFocus />
      </Field>
      <SubmitButton className="w-full" pendingText="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  )
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, null)
  const fields = state && !state.ok ? state.fields : undefined
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="New password" name="password" error={fields?.password} hint="At least 8 characters.">
        <Input type="password" name="password" autoComplete="new-password" minLength={8} required autoFocus />
      </Field>
      <Field label="Confirm password" name="confirm" error={fields?.confirm}>
        <Input type="password" name="confirm" autoComplete="new-password" required />
      </Field>
      <SubmitButton className="w-full" pendingText="Saving…">
        Update password
      </SubmitButton>
    </form>
  )
}
