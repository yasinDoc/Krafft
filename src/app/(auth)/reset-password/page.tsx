import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth'
import { ResetPasswordForm } from '../auth-forms'

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } }

export default async function ResetPasswordPage() {
  // The recovery link signs the user in via /auth/confirm before landing here.
  if (!(await getViewer())) redirect('/login?error=link_expired')
  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      <p className="mt-2 mb-8 text-muted">You&apos;ll stay signed in after updating it.</p>
      <ResetPasswordForm />
    </>
  )
}
