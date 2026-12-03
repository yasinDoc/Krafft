import type { Metadata } from 'next'
import { SiteHeader } from '@/components/layout/site-header'

export const metadata: Metadata = { title: { default: 'Creator dashboard', template: '%s · Creator · Krafft' }, robots: { index: false } }

export default function CreatorRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main">{children}</main>
    </>
  )
}
