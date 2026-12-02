import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/layout/logo'
import { requireAdmin } from '@/lib/auth'
import { AdminNav } from './admin-nav'

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin · Krafft' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-ink text-cream">
        <div className="container-page flex h-14 items-center gap-4">
          <Link href="/admin">
            <Logo className="text-xl text-cream" />
          </Link>
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold">Admin</span>
          <Link href="/" className="ml-auto text-sm text-cream/70 hover:text-cream">
            View site →
          </Link>
        </div>
      </header>
      <div className="container-page py-6">
        <AdminNav />
        <main id="main" className="mt-6">
          {children}
        </main>
      </div>
    </div>
  )
}
