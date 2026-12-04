import Link from 'next/link'
import { PageHeader, StatCard } from '@/components/ui/misc'
import { daysAgoIso, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function AdminOverview() {
  const supabase = await createClient()
  const since = daysAgoIso(30)

  const [pendingCreators, activeProducts, recent, refundFlags] = await Promise.all([
    supabase.from('creator_profiles').select('user_id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase
      .from('orders')
      .select('total, subtotal, status, order_items(commission_amount, fulfillment_status)')
      .gte('created_at', since)
      .in('status', ['confirmed', 'completed']),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .not('refund_due_at', 'is', null)
      .is('refunded_at', null),
  ])

  const orders = recent.data ?? []
  const gmv = orders.reduce((s, o) => s + Number(o.subtotal), 0)
  const commission = orders.reduce(
    (s, o) => s + o.order_items.filter((i) => i.fulfillment_status !== 'cancelled').reduce((t, i) => t + Number(i.commission_amount), 0),
    0,
  )

  return (
    <>
      <PageHeader title="Overview" description="Last 30 days" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="GMV" value={formatTk(gmv)} hint={`${orders.length} confirmed orders`} />
        <StatCard label="Commission" value={formatTk(commission)} />
        <StatCard label="Active products" value={activeProducts.count ?? 0} />
        <StatCard label="Shops to review" value={pendingCreators.count ?? 0} />
      </div>
      {(refundFlags.count ?? 0) > 0 && (
        <Link href="/admin/orders?filter=refund" className="mt-6 block rounded-2xl bg-danger-soft p-4 text-sm text-danger">
          <strong>{refundFlags.count}</strong> paid order(s) need a refund — send it in SSLCommerz, then record it →
        </Link>
      )}
      {(pendingCreators.count ?? 0) > 0 && (
        <Link href="/admin/creators" className="mt-3 block rounded-2xl bg-gold-soft p-4 text-sm text-gold">
          <strong>{pendingCreators.count}</strong> new shop(s) waiting for review →
        </Link>
      )}
    </>
  )
}
