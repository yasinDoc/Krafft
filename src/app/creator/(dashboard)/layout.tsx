import Link from 'next/link'
import { AlertTriangle, Clock } from 'lucide-react'
import { requireCreator } from '@/lib/auth'
import { site } from '@/lib/site'
import { CreatorNav } from './creator-nav'

export default async function CreatorDashboardLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireCreator()
  const { creator } = viewer

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <div className="mb-4 hidden lg:block">
          <p className="text-xs text-muted">Your shop</p>
          <p className="font-display text-xl font-semibold">{creator.shop_name}</p>
          {creator.status === 'approved' && (
            <Link href={`/shop/${creator.username}`} className="text-sm text-accent hover:underline">
              View public shop →
            </Link>
          )}
        </div>
        <CreatorNav />
      </aside>
      <div className="min-w-0">
        {creator.status === 'pending' && (
          <div className="mb-6 flex gap-3 rounded-2xl bg-gold-soft p-4 text-sm text-gold">
            <Clock className="size-5 shrink-0" aria-hidden />
            <p>
              <strong>Your shop is under review.</strong> Add your products now — active listings go live as soon as
              we approve your shop, usually within 2 working days.
            </p>
          </div>
        )}
        {(creator.status === 'rejected' || creator.status === 'suspended') && (
          <div className="mb-6 flex gap-3 rounded-2xl bg-danger-soft p-4 text-sm text-danger">
            <AlertTriangle className="size-5 shrink-0" aria-hidden />
            <p>
              <strong>Your shop is {creator.status}.</strong> {creator.review_note ?? ''} Your listings are hidden. Contact{' '}
              <a href={`mailto:${site.supportEmail}`} className="underline">
                {site.supportEmail}
              </a>
              .
            </p>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
