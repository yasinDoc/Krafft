import { trackingUrl } from '@/lib/couriers/links'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { StatusBadge, statusLabel } from '@/components/ui/badge'
import { requireViewer } from '@/lib/auth'
import { formatDateTime, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { site } from '@/lib/site'
import { OrderActions, ReviewForm } from './order-actions'

export const metadata: Metadata = { title: 'Order details', robots: { index: false } }

const STEPS = ['processing', 'shipped', 'delivered'] as const

export default async function OrderPage({ params, searchParams }: PageProps<'/orders/[id]'>) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const viewer = await requireViewer(`/orders/${id}`)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const supabase = await createClient()
  const { data: order } = await supabase
    .from('orders')
    .select('*, order_items(*, creator:creator_profiles(shop_name, username))')
    .eq('id', id)
    .eq('buyer_id', viewer.id)
    .maybeSingle()
  if (!order) notFound()

  const { data: myReviews } = await supabase
    .from('reviews')
    .select('product_id, rating, comment')
    .eq('buyer_id', viewer.id)
    .in('product_id', order.order_items.map((i) => i.product_id).filter((x): x is string => Boolean(x)))
  const reviewByProduct = new Map((myReviews ?? []).map((r) => [r.product_id, r]))

  const anyShipped = order.order_items.some((i) => i.fulfillment_status === 'shipped' || i.fulfillment_status === 'delivered')
  const canCancel =
    (order.status === 'pending_payment' || order.status === 'confirmed') && !anyShipped && order.payment_status !== 'paid'
  const canPay = order.status === 'pending_payment' && order.payment_method === 'sslcommerz'

  return (
    <div className="container-page max-w-4xl py-10">
      <Banner placed={sp.placed === '1'} payment={typeof sp.payment === 'string' ? sp.payment : undefined} status={order.status} />

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/orders" className="text-sm text-muted hover:text-accent">
            ← All orders
          </Link>
          <h1 className="mt-2 text-4xl font-semibold">{order.order_number}</h1>
          <p className="mt-1 text-sm text-muted">Placed {formatDateTime(order.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment_status} />
        </div>
      </div>

      {(canPay || canCancel) && <OrderActions orderId={order.id} canPay={canPay} canCancel={canCancel} expiresAt={order.expires_at} />}

      <section id="reviews" className="card scroll-mt-24 divide-y divide-line">
        {order.order_items.map((item) => {
          const creator = item.creator as unknown as { shop_name: string; username: string } | null
          const stepIndex = STEPS.indexOf(item.fulfillment_status as (typeof STEPS)[number])
          const review = item.product_id ? reviewByProduct.get(item.product_id) : undefined
          return (
            <div key={item.id} className="p-5">
              <div className="flex gap-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-paper">
                  {item.product_image && <Image src={item.product_image} alt="" fill sizes="80px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-4">
                    <div>
                      {item.product_id ? (
                        <Link href={`/products/${item.product_id}`} className="font-medium hover:text-accent">
                          {item.product_title}
                        </Link>
                      ) : (
                        <p className="font-medium">{item.product_title}</p>
                      )}
                      {creator && (
                        <p className="text-sm text-muted">
                          by{' '}
                          <Link href={`/shop/${creator.username}`} className="hover:text-accent">
                            {creator.shop_name}
                          </Link>{' '}
                          · Qty {item.quantity}
                        </p>
                      )}
                    </div>
                    <p className="font-medium whitespace-nowrap">{formatTk(item.subtotal)}</p>
                  </div>

                  {item.fulfillment_status === 'cancelled' ? (
                    <p className="mt-3 text-sm text-danger">Cancelled</p>
                  ) : item.fulfillment_status === 'pending' ? (
                    <p className="mt-3 text-sm text-gold">Waiting for payment</p>
                  ) : (
                    <ol className="mt-4 grid grid-cols-3 gap-2 text-xs" aria-label="Delivery progress">
                      {STEPS.map((step, i) => (
                        <li key={step} className="space-y-1.5">
                          <div className={`h-1.5 rounded-full ${i <= stepIndex ? 'bg-sage' : 'bg-line'}`} />
                          <p className={i <= stepIndex ? 'font-medium text-ink' : 'text-muted'}>{statusLabel(step)}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                  {item.courier && (
                    <p className="mt-3 text-sm text-ink-soft">
                      {item.courier}
                      {item.tracking_number && (
                        <>
                          {' '}
                          · Tracking <span className="font-mono">{item.tracking_number}</span>
                          {trackingUrl(item.courier, item.tracking_number) && (
                            <>
                              {' '}
                              ·{' '}
                              <a
                                href={trackingUrl(item.courier, item.tracking_number)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-accent underline underline-offset-2"
                              >
                                Track parcel
                              </a>
                            </>
                          )}
                        </>
                      )}
                    </p>
                  )}
                </div>
              </div>
              {item.fulfillment_status === 'delivered' && item.product_id && (
                <ReviewForm productId={item.product_id} existing={review ? { rating: review.rating, comment: review.comment } : null} />
              )}
            </div>
          )
        })}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-sans text-sm font-semibold tracking-wider uppercase">Delivery to</h2>
          <address className="mt-3 text-sm leading-6 not-italic text-ink-soft">
            {order.shipping_name}
            <br />
            {order.shipping_phone}
            <br />
            {order.shipping_address}
            <br />
            {order.shipping_city}
          </address>
          {order.notes && <p className="mt-3 text-sm text-muted">Note: {order.notes}</p>}
        </section>
        <section className="card p-5">
          <h2 className="font-sans text-sm font-semibold tracking-wider uppercase">Payment</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <Row label="Method" value={statusLabel(order.payment_method)} />
            <Row label="Subtotal" value={formatTk(order.subtotal)} />
            <Row label="Delivery" value={formatTk(order.shipping_fee)} />
            <div className="flex justify-between border-t border-line pt-2 font-semibold">
              <dt>Total</dt>
              <dd>{formatTk(order.total)}</dd>
            </div>
          </dl>
          {order.refund_due_at && !order.refunded_at && (
            <p className="mt-3 rounded-xl bg-gold-soft px-3 py-2 text-sm text-gold">
              Refund in progress — we aim to return {formatTk(order.total)} to your original payment method within 10
              working days.
            </p>
          )}
          {order.refunded_at && (
            <p className="mt-3 rounded-xl bg-sage-soft px-3 py-2 text-sm text-sage">
              Refunded on {formatDateTime(order.refunded_at)}.
            </p>
          )}
          {order.status !== 'pending_payment' && order.status !== 'cancelled' && (
            <Link href={`/orders/${order.id}/receipt`} className="mt-3 inline-block text-sm text-accent hover:underline">
              View / print receipt
            </Link>
          )}
        </section>
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Need help with this order? Email{' '}
        <a href={`mailto:${site.supportEmail}?subject=${encodeURIComponent(order.order_number)}`} className="text-accent underline">
          {site.supportEmail}
        </a>
      </p>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Banner({ placed, payment, status }: { placed: boolean; payment?: string; status: string }) {
  if (payment === 'paid' || (placed && status === 'confirmed'))
    return (
      <div role="status" className="mb-8 flex gap-3 rounded-2xl bg-sage-soft p-5 text-sage">
        <CheckCircle2 className="size-6 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">Thank you — your order is confirmed!</p>
          <p className="text-sm">We&apos;ve emailed you a receipt. Each creator will ship their pieces to you directly.</p>
        </div>
      </div>
    )
  if (payment === 'failed' || payment === 'cancelled' || payment === 'error')
    return (
      <div role="alert" className="mb-8 flex gap-3 rounded-2xl bg-danger-soft p-5 text-danger">
        <XCircle className="size-6 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">
            {payment === 'cancelled' ? 'Payment cancelled' : 'Payment didn’t go through'}
          </p>
          <p className="text-sm">Your items are still reserved for a short while — you can try again below.</p>
        </div>
      </div>
    )
  if (status === 'pending_payment')
    return (
      <div className="mb-8 flex gap-3 rounded-2xl bg-gold-soft p-5 text-gold">
        <Clock className="size-6 shrink-0" aria-hidden />
        <p className="text-sm">This order is waiting for payment.</p>
      </div>
    )
  return null
}
