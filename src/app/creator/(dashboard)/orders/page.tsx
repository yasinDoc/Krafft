import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { cn } from '@/components/ui/utils'
import { requireCreator } from '@/lib/auth'
import { codAmountFor } from '@/lib/couriers/cod'
import { credentialsKey } from '@/lib/couriers/crypto'
import { formatDateTime, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import type { ShipmentStatus } from '@/types/database'
import { BookingPanel, ShipmentPanel } from './booking-panel'
import { FulfillmentForm } from './fulfillment-form'

export const metadata = { title: 'Orders' }

const TABS = [
  { key: 'to_ship', label: 'To ship', match: ['processing'] },
  { key: 'shipped', label: 'Shipped', match: ['shipped'] },
  { key: 'done', label: 'Delivered', match: ['delivered'] },
  { key: 'cancelled', label: 'Cancelled', match: ['cancelled'] },
] as const

export default async function CreatorOrdersPage({ searchParams }: PageProps<'/creator/orders'>) {
  const { id: creatorId } = await requireCreator()
  const { tab: rawTab } = await searchParams
  const tab = TABS.find((t) => t.key === rawTab) ?? TABS[0]
  const supabase = await createClient()
  const [{ data, error }, { data: shipmentRows }, { data: accounts }] = await Promise.all([
    supabase.rpc('get_creator_order_items'),
    supabase
      .from('shipments')
      .select('order_id, courier, status, consignment_id, tracking_code, courier_status')
      .eq('creator_id', creatorId),
    supabase.rpc('get_creator_courier_accounts'),
  ])
  if (error) throw error
  const all = data ?? []
  const items = all.filter((i) => (tab.match as readonly string[]).includes(i.fulfillment_status))

  // Courier booking: one parcel per order, shown on the order's first card in this tab.
  const couriers = credentialsKey() ? (accounts ?? []).map((a) => a.courier) : []
  const shipments = new Map((shipmentRows ?? []).map((s) => [s.order_id, s]))
  const leadItem = new Map<string, string>()
  for (const i of items) if (!leadItem.has(i.order_id)) leadItem.set(i.order_id, i.item_id)
  const parcelOf = (orderId: string) => {
    const mine = all.filter((x) => x.order_id === orderId)
    return {
      count: mine.filter((x) => x.fulfillment_status === 'processing').length,
      cod: codAmountFor({
        paymentMethod: mine[0]!.payment_method,
        items: mine.map((x) => ({ subtotal: x.subtotal, shippingShare: x.shipping_share, fulfillmentStatus: x.fulfillment_status })),
      }),
    }
  }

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

              {i.order_status === 'confirmed' && (i.fulfillment_status === 'processing' || i.fulfillment_status === 'shipped') && (
                <Fulfillment
                  item={i}
                  lead={leadItem.get(i.order_id) === i.item_id}
                  shipment={shipments.get(i.order_id)}
                  couriers={couriers}
                  parcel={parcelOf}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

type OrderItem = {
  item_id: string
  order_id: string
  order_number: string
  fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  shipping_city: string | null
}

/** What to show under a card: courier booking, a booked parcel's status, or the manual form. */
function Fulfillment({
  item,
  lead,
  shipment,
  couriers,
  parcel,
}: {
  item: OrderItem
  lead: boolean
  shipment?: {
    courier: 'steadfast' | 'pathao'
    status: ShipmentStatus
    consignment_id: string | null
    tracking_code: string | null
    courier_status: string | null
  }
  couriers: ('steadfast' | 'pathao')[]
  parcel: (orderId: string) => { count: number; cod: number }
}) {
  const sameParcel = <p className="mt-4 border-t border-line pt-4 text-sm text-muted">In the same parcel as the first item of {item.order_number}.</p>

  if (item.fulfillment_status === 'processing') {
    if (shipment) return lead ? <p className="mt-4 border-t border-line pt-4 text-sm text-muted">Booking with the courier… refresh in a moment.</p> : sameParcel
    if (couriers.length === 0) return <FulfillmentForm itemId={item.item_id} current="processing" />
    if (!lead) {
      return (
        <div className="mt-4 border-t border-line pt-4 text-sm">
          <p className="text-muted">Booked together with the first item of {item.order_number}.</p>
          <details className="mt-2">
            <summary className="cursor-pointer text-muted">Shipping this one separately? Enter its tracking number by hand</summary>
            <FulfillmentForm itemId={item.item_id} current="processing" />
          </details>
        </div>
      )
    }
    const { count, cod } = parcel(item.order_id)
    return (
      <BookingPanel
        itemId={item.item_id}
        orderId={item.order_id}
        orderNumber={item.order_number}
        couriers={couriers}
        codAmount={cod}
        itemCount={count}
        shippingCity={item.shipping_city ?? ''}
      />
    )
  }

  // Shipped: a booked parcel updates itself; anything else is marked delivered by hand.
  if (shipment && shipment.status !== 'booking') {
    return lead ? (
      <ShipmentPanel
        orderId={item.order_id}
        courier={shipment.courier}
        status={shipment.status}
        courierStatus={shipment.courier_status}
        consignmentId={shipment.consignment_id}
        trackingCode={shipment.tracking_code}
      />
    ) : null
  }
  return <FulfillmentForm itemId={item.item_id} current="shipped" />
}
