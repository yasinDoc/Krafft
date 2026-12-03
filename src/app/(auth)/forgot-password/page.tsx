import type { Metadata } from 'next'
import Link from 'next/link'
import { ForgotPasswordForm } from '../auth-forms'

export const metadata: Metadata = { title: 'Reset password', robots: { index: false } }

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Forgot your password?</h1>
      <p className="mt-2 mb-8 text-muted">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <ForgotPasswordForm />
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  )
}
