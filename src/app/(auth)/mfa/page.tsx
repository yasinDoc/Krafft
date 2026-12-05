import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { adminMfaState, requireViewer, safeNext } from '@/lib/auth'
import { MfaVerify } from './mfa-forms'

export const metadata: Metadata = { title: 'Two-factor verification', robots: { index: false } }

export default async function MfaVerifyPage({ searchParams }: PageProps<'/mfa'>) {
  const next = safeNext((await searchParams).next, '/admin')
  await requireViewer(`/mfa?next=${encodeURIComponent(next)}`)
  const state = await adminMfaState()
  if (state === 'ok') redirect(next)
  if (state === 'setup') redirect(`/mfa/setup?next=${encodeURIComponent(next)}`)

  return (
    <>
      <h1 className="text-3xl font-semibold">Two-factor verification</h1>
      <p className="mt-2 mb-8 text-muted">Enter the 6-digit code from your authenticator app to continue to the admin area.</p>
      <MfaVerify next={next} />
    </>
  )
}
