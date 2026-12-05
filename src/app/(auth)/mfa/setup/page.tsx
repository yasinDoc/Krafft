import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { adminMfaState, requireViewer, safeNext } from '@/lib/auth'
import { MfaSetup } from '../mfa-forms'

export const metadata: Metadata = { title: 'Set up two-factor sign-in', robots: { index: false } }

export default async function MfaSetupPage({ searchParams }: PageProps<'/mfa/setup'>) {
  const next = safeNext((await searchParams).next, '/admin')
  await requireViewer(`/mfa/setup?next=${encodeURIComponent(next)}`)
  const state = await adminMfaState()
  if (state === 'ok') redirect(next)
  if (state === 'verify') redirect(`/mfa?next=${encodeURIComponent(next)}`)

  return (
    <>
      <h1 className="text-3xl font-semibold">Set up two-factor sign-in</h1>
      <p className="mt-2 mb-8 text-muted">
        Admin accounts can approve shops and move money, so they need a code from your phone as well as your password.
        You&apos;ll do this once; after that, you&apos;ll enter a code when you sign in.
      </p>
      <MfaSetup next={next} />
    </>
  )
}
