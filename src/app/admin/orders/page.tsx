import { SHIPMENT_STATUS_LABELS } from '@/lib/couriers/links'
import Link from 'next/link'
import { StatusBadge, statusLabel } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { Pagination } from '@/components/ui/pagination'
import { cn } from '@/components/ui/utils'
import { formatDateTime, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { CancelOrderButton, MarkDeliveredButton, MarkRefundedForm } from './order-buttons'

export const metadata = { title: 'Orders' }

const FILTERS = {
  open: { label: 'Open', status: ['confirmed'] },
  pending_payment: { label: 'Awaiting payment', status: ['pending_payment'] },
  completed: { label: 'Completed', status: ['completed'] },
  cancelled: { label: 'Cancelled', status: ['cancelled'] },
  refund: { label: 'Needs refund', status: ['cancelled'] },
} as const
type FilterKey = keyof typeof FILTERS
const PAGE = 25

export default async function AdminOrdersPage({ searchParams }: PageProps<'/admin/orders'>) {
  const sp = await searchParams
  const key = (Object.keys(FILTERS) as FilterKey[]).find((k) => k === sp.filter) ?? 'open'
  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  const q = typeof sp.q === 'string' ? sp.q.trim().toUpperCase().slice(0, 20) : ''

  const supabase = await createClient()
  let query = supabase
    .from('orders')
    .select(
      'id, order_number, status, payment_status, payment_method, total, created_at, refund_due_at, refunded_at, refund_reference, shipping_name, shipping_phone, shipping_city, order_items(id, product_title, quantity, fulfillment_status, courier, tracking_number, creator:creator_profiles(shop_name)), shipments(courier, status, courier_status, consignment_id)',
      { count: 'exact' },
    )
    .in('status', [...FILTERS[key].status])
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1)
  // Refund due = a paid order was cancelled and nobody has recorded the refund yet.
  if (key === 'refund') query = query.not('refund_due_at', 'is', null).is('refunded_at', null)
  if (q) query = query.ilike('order_number', `%${q.replace(/[%_]/g, '')}%`)
  const { data: orders, count, error } = await query
  if (error) throw error

  return (
    <>
      <PageHeader title="Orders" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2">
          {(Object.keys(FILTERS) as FilterKey[]).map((k) => (
            <Link
              key={k}
              href={`/admin/orders?filter=${k}`}
              className={cn('rounded-full border px-4 py-1.5 text-sm', k === key ? 'border-ink bg-ink text-cream' : 'border-line bg-white')}
            >
              {FILTERS[k].label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2">
          <input type="hidden" name="filter" value={key} />
          <input name="q" defaultValue={q} placeholder="KR-100001" aria-label="Order number" className="field-input h-9 w-40" />
          <button className="h-9 rounded-full border border-line bg-white px-4 text-sm">Search</button>
        </form>
      </div>
      {!orders?.length ? (
        <EmptyState title="No orders" />
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="card p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {o.order_number} · {formatTk(o.total)}
                  </p>
                  <p className="text-muted">
                    {formatDateTime(o.created_at)} · {o.shipping_name} · {o.shipping_phone} · {o.shipping_city}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={o.status} />
                  <StatusBadge status={o.payment_status} />
                  <span className="text-xs text-muted">{statusLabel(o.payment_method)}</span>
                  {(o.status === 'confirmed' || o.status === 'pending_payment') && <CancelOrderButton orderId={o.id} paid={o.payment_status === 'paid'} />}
                </div>
              </div>
              {o.refund_due_at && !o.refunded_at && (
                <div className="mt-3 rounded-xl border border-danger/20 bg-danger-soft p-4">
                  <p className="text-danger">
                    <strong>Refund of {formatTk(o.total)} due</strong> since {formatDateTime(o.refund_due_at)}. Send it in the
                    SSLCommerz merchant panel, then record the refund reference:
                  </p>
                  <MarkRefundedForm orderId={o.id} />
                </div>
              )}
              {o.refunded_at && (
                <p className="mt-3 text-sage">
                  Refunded {formatDateTime(o.refunded_at)} · ref <span className="font-mono">{o.refund_reference}</span>
                </p>
              )}
              {o.shipments.map((s) => (
                <p
                  key={s.consignment_id ?? s.courier}
                  className={`mt-3 text-sm ${['returned', 'cancelled', 'partial_delivered', 'unknown'].includes(s.status) ? 'text-danger' : 'text-ink-soft'}`}
                >
                  {s.courier === 'steadfast' ? 'Steadfast' : 'Pathao'} parcel{' '}
                  <span className="font-mono">{s.consignment_id ?? '—'}</span> · {SHIPMENT_STATUS_LABELS[s.status] ?? s.status}
                  {s.courier_status && <span className="text-muted"> (courier: {s.courier_status})</span>}
                </p>
              ))}
              <ul className="mt-3 divide-y divide-line rounded-xl bg-paper px-4">
                {o.order_items.map((i) => {
                  const creator = i.creator as unknown as { shop_name: string } | null
                  return (
                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span>
                        {i.product_title} × {i.quantity} <span className="text-muted">· {creator?.shop_name}</span>
                        {i.courier && <span className="text-muted"> · {i.courier} {i.tracking_number}</span>}
                      </span>
                      <span className="flex items-center gap-2">
                        <StatusBadge status={i.fulfillment_status} />
                        {o.status === 'confirmed' && (i.fulfillment_status === 'processing' || i.fulfillment_status === 'shipped') && (
                          <MarkDeliveredButton itemId={i.id} />
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        total={count ?? 0}
        pageSize={PAGE}
        href={(p) => `/admin/orders?filter=${key}${q ? `&q=${q}` : ''}&page=${p}`}
      />
    </>
  )
}
