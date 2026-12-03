import Link from 'next/link'
import { Logo } from '@/components/layout/logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-cream lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_90%_20%,rgb(200_168_130/0.18),transparent_60%),radial-gradient(ellipse_60%_80%_at_10%_80%,rgb(196_84_43/0.14),transparent_55%)]"
        />
        <Logo className="relative text-cream" />
        <div className="relative max-w-md">
          <p className="eyebrow text-warm">Handmade in Bangladesh</p>
          <p className="mt-4 font-display text-4xl leading-tight">
            Every piece on Krafft is made by a real person. Meet them.
          </p>
        </div>
        <p className="relative text-sm text-cream/50">Kantha · Jamdani · Natural skincare · Jute · Pottery</p>
      </aside>
      <main id="main" className="flex flex-col px-6 py-10 sm:px-12">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  )
}
