import { EmptyState, PageHeader } from '@/components/ui/misc'
import { Pagination } from '@/components/ui/pagination'
import { formatDateTime } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Activity' }
const PAGE = 50

const LABELS: Record<string, string> = {
  'shop.review': 'Reviewed shop',
  'product.status': 'Changed product status',
  'order.cancel': 'Cancelled order',
  'order.refunded': 'Recorded refund',
  'item.fulfillment': 'Updated delivery',
  'payout.payout': 'Recorded payout',
  'payout.collection': 'Recorded collection',
}

function summary(action: string, d: Record<string, unknown>) {
  const s = (k: string) => (d[k] == null ? '' : String(d[k]))
  switch (action) {
    case 'shop.review':
      return `${s('shop')}: ${s('status_from')} → ${s('status_to')}, commission ${s('commission_to')}${d.note ? ` — “${s('note')}”` : ''}`
    case 'product.status':
      return `${s('title')}: ${s('from')} → ${s('to')}`
    case 'order.cancel':
      return `${s('order_number')} (${s('payment_status')}, ৳${s('total')})`
    case 'order.refunded':
      return `${s('order_number')} ৳${s('total')} · ref ${s('reference')}`
    case 'item.fulfillment':
      return `${s('product')}: ${s('from')} → ${s('to')}`
    default:
      return `৳${s('amount')} via ${s('method')}${d.reference ? ` · ref ${s('reference')}` : ''}`
  }
}

export default async function AdminActivityPage({ searchParams }: PageProps<'/admin/activity'>) {
  const sp = await searchParams
  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  const supabase = await createClient()
  const { data: events, count, error } = await supabase
    .from('admin_events')
    .select('id, action, details, created_at, actor:profiles(full_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1)
  if (error) throw error

  return (
    <>
      <PageHeader
        title="Activity"
        description="Every admin change to shops, products, orders, refunds and payouts is recorded here automatically and can't be edited."
      />
      {!events?.length ? (
        <EmptyState title="No admin activity yet" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-left text-xs tracking-wider text-muted uppercase">
              <tr>
                <th className="p-3 font-medium">When</th>
                <th className="p-3 font-medium">Who</th>
                <th className="p-3 font-medium">What</th>
                <th className="p-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((e) => {
                const actor = e.actor as unknown as { full_name: string | null; email: string } | null
                return (
                  <tr key={e.id}>
                    <td className="p-3 whitespace-nowrap text-muted">{formatDateTime(e.created_at)}</td>
                    <td className="p-3">{actor?.full_name ?? actor?.email ?? 'Deleted user'}</td>
                    <td className="p-3 font-medium">{LABELS[e.action] ?? e.action}</td>
                    <td className="p-3 text-ink-soft">{summary(e.action, (e.details ?? {}) as Record<string, unknown>)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} href={(p) => `/admin/activity?page=${p}`} />
    </>
  )
}
