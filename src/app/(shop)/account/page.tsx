import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/ui/misc'
import { requireViewer } from '@/lib/auth'
import { AccountForm, DeleteAccountForm } from './account-form'

export const metadata: Metadata = { title: 'Account', robots: { index: false } }

export default async function AccountPage({ searchParams }: PageProps<'/account'>) {
  const viewer = await requireViewer('/account')
  const { password } = await searchParams
  return (
    <div className="container-page max-w-2xl py-10">
      <PageHeader title="Account" description={viewer.email} />
      {password === 'updated' && (
        <p role="status" className="mb-6 rounded-xl bg-sage-soft px-4 py-3 text-sm text-sage">
          Your password has been updated.
        </p>
      )}
      <AccountForm defaults={{ fullName: viewer.profile.full_name ?? '', phone: viewer.profile.phone ?? '' }} />
      <div className="card mt-6 flex items-center justify-between p-6">
        <div>
          <h2 className="font-sans font-medium">Password</h2>
          <p className="text-sm text-muted">We&apos;ll email you a secure link to set a new one.</p>
        </div>
        <Link href="/forgot-password" className="text-sm font-medium text-accent hover:underline">
          Change password
        </Link>
      </div>
      {!viewer.creator && (
        <div className="card mt-6 flex items-center justify-between p-6">
          <div>
            <h2 className="font-sans font-medium">Sell on Krafft</h2>
            <p className="text-sm text-muted">Open a free shop for your handmade work.</p>
          </div>
          <Link href="/sell" className="text-sm font-medium text-accent hover:underline">
            Learn more
          </Link>
        </div>
      )}
      {viewer.profile.role !== 'admin' && <DeleteAccountForm isCreator={Boolean(viewer.creator)} />}
    </div>
  )
}
