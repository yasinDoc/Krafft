import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Logo } from '@/components/layout/logo'
import { statusLabel } from '@/components/ui/badge'
import { requireViewer } from '@/lib/auth'
import { formatDateTime, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { site } from '@/lib/site'
import { PrintButton } from './print-button'

export const metadata: Metadata = { title: 'Receipt', robots: { index: false } }

export default async function ReceiptPage({ params }: PageProps<'/orders/[id]/receipt'>) {
  const { id } = await params
  const viewer = await requireViewer(`/orders/${id}/receipt`)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const supabase = await createClient()
  const { data: order } = await supabase
    .from('orders')
    .select('*, order_items(id, product_title, quantity, unit_price, subtotal, fulfillment_status, creator:creator_profiles(shop_name))')
    .eq('id', id)
    .eq('buyer_id', viewer.id)
    .maybeSingle()
  if (!order || order.status === 'pending_payment') notFound()

  const items = order.order_items.filter((i) => i.fulfillment_status !== 'cancelled' || order.status === 'cancelled')

  return (
    <div className="container-page max-w-3xl py-10 print:max-w-none print:py-0">
      <div className="mb-6 flex justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="card p-8 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted">
              {site.legalName} · {site.address}
              <br />
              {site.supportEmail}
              {site.supportPhone && <> · {site.supportPhone}</>}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="font-display text-2xl font-semibold">Receipt</p>
            <p className="mt-1 font-mono">{order.order_number}</p>
            <p className="text-muted">{formatDateTime(order.paid_at ?? order.created_at)}</p>
          </div>
        </header>

        <section className="grid gap-6 py-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">Billed &amp; shipped to</p>
            <p className="mt-1 leading-6">
              {order.shipping_name}
              <br />
              {order.shipping_phone}
              <br />
              {order.shipping_address}, {order.shipping_city}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">Payment</p>
            <p className="mt-1 leading-6">
              {statusLabel(order.payment_method)}
              <br />
              Status: {statusLabel(order.payment_status)}
              {order.refunded_at && (
                <>
                  <br />
                  Refunded {formatDateTime(order.refunded_at)}
                </>
              )}
            </p>
          </div>
        </section>

        <table className="w-full text-sm">
          <thead className="border-y border-line text-left text-xs tracking-wider text-muted uppercase">
            <tr>
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Unit</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((i) => (
              <tr key={i.id}>
                <td className="py-2">
                  {i.product_title}
                  <span className="block text-xs text-muted">
                    Sold by {(i.creator as unknown as { shop_name: string } | null)?.shop_name ?? 'a Krafft creator'}
                  </span>
                </td>
                <td className="py-2 text-right">{i.quantity}</td>
                <td className="py-2 text-right">{formatTk(i.unit_price)}</td>
                <td className="py-2 text-right">{formatTk(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatTk(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd>{formatTk(order.shipping_fee)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
            <dt>Total (BDT)</dt>
            <dd>{formatTk(order.total)}</dd>
          </div>
        </dl>

        <p className="mt-8 border-t border-line pt-4 text-xs text-muted">
          Items are sold by independent creators through the {site.name} marketplace. Prices include any applicable VAT.
          Keep this receipt for returns — see “Returns &amp; refunds” on our website.
        </p>
      </article>
    </div>
  )
}
