import Link from 'next/link'
import { ArrowRight, PartyPopper } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { PageHeader, StatCard } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { formatDate, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function CreatorOverviewPage({ searchParams }: PageProps<'/creator'>) {
  const viewer = await requireCreator()
  const { welcome } = await searchParams
  const supabase = await createClient()

  const [{ data: products }, { data: balance }, { data: items }, { data: payout }] = await Promise.all([
    supabase.from('products').select('status').eq('creator_id', viewer.id),
    supabase.rpc('creator_balance'),
    supabase.rpc('get_creator_order_items'),
    supabase.from('creator_payout_details').select('creator_id').eq('creator_id', viewer.id).maybeSingle(),
  ])

  const counts = (products ?? []).reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1
    return acc
  }, {})
  const toShip = (items ?? []).filter((i) => i.fulfillment_status === 'processing')
  const bal = balance?.[0]
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const thisMonth = (items ?? []).filter((i) => new Date(i.created_at) >= monthStart && i.fulfillment_status !== 'cancelled')

  const checklist = [
    { done: (products?.length ?? 0) > 0, label: 'Add your first product', href: '/creator/products/new' },
    { done: Boolean(viewer.creator.avatar_url), label: 'Add a shop photo', href: '/creator/settings' },
    { done: Boolean(payout), label: 'Add payout details (bKash, Nagad or bank)', href: '/creator/settings#payouts' },
    { done: viewer.creator.status === 'approved', label: 'Get approved by Krafft', href: '/creator' },
  ]

  return (
    <>
      {welcome === '1' && (
        <div role="status" className="mb-6 flex gap-3 rounded-2xl bg-sage-soft p-4 text-sage">
          <PartyPopper className="size-5 shrink-0" aria-hidden />
          <p className="text-sm">
            <strong>Your shop is created!</strong> Next, add your products and payout details.
          </p>
        </div>
      )}
      <PageHeader eyebrow="Overview" title={`Hello, ${viewer.creator.shop_name}`} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="To ship" value={toShip.length} hint="Orders waiting for you" />
        <StatCard label="Sold this month" value={thisMonth.reduce((n, i) => n + i.quantity, 0)} hint="Items" />
        {Number(bal?.available ?? 0) < 0 ? (
          <StatCard label="You owe Krafft" value={formatTk(-Number(bal?.available))} hint="COD commission — see Earnings" />
        ) : (
          <StatCard label="Available" value={formatTk(bal?.available ?? 0)} hint="Ready for payout" />
        )}
        <StatCard label="Active listings" value={counts.active ?? 0} hint={`${counts.draft ?? 0} drafts · ${counts.sold_out ?? 0} sold out`} />
      </div>

      {checklist.some((c) => !c.done) && (
        <section className="card mt-8 p-6">
          <h2 className="text-xl font-semibold">Get your shop ready</h2>
          <ul className="mt-4 space-y-2">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-paper">
                  <span
                    className={`flex size-5 items-center justify-center rounded-full border text-[11px] ${
                      c.done ? 'border-sage bg-sage text-white' : 'border-line'
                    }`}
                    aria-hidden
                  >
                    {c.done ? '✓' : ''}
                  </span>
                  <span className={c.done ? 'text-muted line-through' : ''}>{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card mt-8">
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="text-xl font-semibold">Orders to ship</h2>
          <Link href="/creator/orders" className="flex items-center gap-1 text-sm text-accent hover:underline">
            All orders <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        {toShip.length === 0 ? (
          <p className="p-5 text-sm text-muted">Nothing to ship right now.</p>
        ) : (
          <ul className="divide-y divide-line">
            {toShip.slice(0, 5).map((i) => (
              <li key={i.item_id} className="flex items-center justify-between gap-4 p-5 text-sm">
                <div>
                  <p className="font-medium">
                    {i.product_title} × {i.quantity}
                  </p>
                  <p className="text-muted">
                    {i.order_number} · {formatDate(i.created_at)} · {i.shipping_city}
                  </p>
                </div>
                <StatusBadge status={i.payment_method} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
