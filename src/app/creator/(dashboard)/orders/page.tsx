import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { cn } from '@/components/ui/utils'
import { requireCreator } from '@/lib/auth'
import { formatDateTime, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { FulfillmentForm } from './fulfillment-form'

export const metadata = { title: 'Orders' }

const TABS = [
  { key: 'to_ship', label: 'To ship', match: ['processing'] },
  { key: 'shipped', label: 'Shipped', match: ['shipped'] },
  { key: 'done', label: 'Delivered', match: ['delivered'] },
  { key: 'cancelled', label: 'Cancelled', match: ['cancelled'] },
] as const

export default async function CreatorOrdersPage({ searchParams }: PageProps<'/creator/orders'>) {
  await requireCreator()
  const { tab: rawTab } = await searchParams
  const tab = TABS.find((t) => t.key === rawTab) ?? TABS[0]
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_creator_order_items')
  if (error) throw error
  const all = data ?? []
  const items = all.filter((i) => (tab.match as readonly string[]).includes(i.fulfillment_status))

  return (
    <>
      <PageHeader title="Orders" description="Ship within 2 working days and add the tracking number so buyers can follow their parcel." />
      <nav className="mb-6 flex gap-2 overflow-x-auto" aria-label="Order status">
        {TABS.map((t) => {
          const count = all.filter((i) => (t.match as readonly string[]).includes(i.fulfillment_status)).length
          return (
            <Link
              key={t.key}
              href={`/creator/orders?tab=${t.key}`}
              aria-current={t.key === tab.key ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-full border px-4 py-1.5 text-sm',
                t.key === tab.key ? 'border-ink bg-ink text-cream' : 'border-line bg-white hover:border-ink/30',
              )}
            >
              {t.label} <span className="opacity-60">{count}</span>
            </Link>
          )
        })}
      </nav>

      {items.length === 0 ? (
        <EmptyState icon={<ShoppingCart className="size-6" />} title="Nothing here" description="New orders appear here as soon as they're confirmed." />
      ) : (
        <ul className="space-y-4">
          {items.map((i) => (
            <li key={i.item_id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex gap-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-paper">
                    {i.product_image && <Image src={i.product_image} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <div>
                    <p className="font-medium">
                      {i.product_title} × {i.quantity}
                    </p>
                    <p className="text-sm text-muted">
                      {i.order_number} · {formatDateTime(i.created_at)}
                    </p>
                    <p className="mt-1 text-sm">
                      {i.payment_method === 'cod' ? (
                        <>
                          Courier collects <strong>{formatTk(Number(i.subtotal) + Number(i.shipping_share))}</strong> for you{' '}
                          <span className="text-muted">· Krafft commission {formatTk(i.commission_amount)}</span>
                        </>
                      ) : (
                        <>
                          You earn <strong>{formatTk(Number(i.creator_payout) + Number(i.shipping_share))}</strong>{' '}
                          <span className="text-muted">
                            ({formatTk(i.subtotal)} − commission{Number(i.shipping_share) > 0 ? ' + delivery fee' : ''})
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={i.fulfillment_status} />
                  <StatusBadge status={i.payment_method} />
                </div>
              </div>

              {i.shipping_name && (
                <div className="mt-4 rounded-xl bg-paper p-4 text-sm">
                  <p className="text-xs font-medium tracking-wider text-muted uppercase">Ship to</p>
                  <address className="mt-1 leading-6 not-italic">
                    {i.shipping_name} · <a href={`tel:${i.shipping_phone}`} className="underline">{i.shipping_phone}</a>
                    <br />
                    {i.shipping_address}, {i.shipping_city}
                  </address>
                  {i.payment_method === 'cod' && i.fulfillment_status !== 'delivered' && (
                    <p className="mt-2 text-gold">
                      Cash on delivery — ask the courier to collect the amount shown on the buyer&apos;s order.
                    </p>
                  )}
                </div>
              )}

              {i.courier && (
                <p className="mt-3 text-sm text-ink-soft">
                  {i.courier}
                  {i.tracking_number && <> · <span className="font-mono">{i.tracking_number}</span></>}
                </p>
              )}

              {(i.fulfillment_status === 'processing' || i.fulfillment_status === 'shipped') && i.order_status === 'confirmed' && (
                <FulfillmentForm itemId={i.item_id} current={i.fulfillment_status} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
