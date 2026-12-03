import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/layout/logo'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Link href="/">
        <Logo />
      </Link>
      <p className="eyebrow mt-12">404</p>
      <h1 className="mt-3 text-4xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted">It may have sold out, been removed, or the link may be mistyped.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/products" className="inline-flex h-11 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-dark">
          Browse products
        </Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 hover:bg-paper">
          Home
        </Link>
      </div>
    </main>
  )
}
