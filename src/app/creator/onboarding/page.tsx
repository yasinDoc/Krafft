import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { requireViewer } from '@/lib/auth'
import { OnboardingForm } from './onboarding-form'

export const metadata: Metadata = { title: 'Open your shop' }

export default async function OnboardingPage() {
  const viewer = await requireViewer('/creator/onboarding')
  if (viewer.creator) redirect('/creator')

  return (
    <div className="container-page max-w-2xl py-12">
      <p className="eyebrow mb-2">Step 1 of 2</p>
      <h1 className="text-4xl font-semibold">Tell us about your shop</h1>
      <p className="mt-2 mb-8 text-muted">
        This is what buyers see. You can change everything except your username later.
      </p>
      <OnboardingForm defaultName={viewer.profile.full_name ?? ''} />
    </div>
  )
}
