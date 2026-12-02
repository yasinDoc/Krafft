import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Package } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { requireViewer } from '@/lib/auth'
import { formatDate, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'My orders', robots: { index: false } }

export default async function OrdersPage() {
  const viewer = await requireViewer('/orders')
  const supabase = await createClient()
  const { data: orders, error } = await supabase
    .from('orders')
    .select('id, order_number, status, payment_status, payment_method, total, created_at, order_items(id, product_title, product_image, quantity)')
    .eq('buyer_id', viewer.id)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error

  return (
    <div className="container-page max-w-4xl py-10">
      <PageHeader title="My orders" />
      {!orders?.length ? (
        <EmptyState
          icon={<Package className="size-6" />}
          title="No orders yet"
          description="When you buy something, you can track it here."
          action={{ href: '/products', label: 'Start shopping' }}
        />
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="card block p-5 transition hover:border-ink/20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{o.order_number}</p>
                    <p className="text-sm text-muted">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={o.status} />
                    <span className="font-medium">{formatTk(o.total)}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {o.order_items.slice(0, 5).map((i) => (
                    <div key={i.id} className="relative size-12 overflow-hidden rounded-lg bg-paper">
                      {i.product_image && <Image src={i.product_image} alt="" fill sizes="48px" className="object-cover" />}
                    </div>
                  ))}
                  <p className="ml-2 line-clamp-1 text-sm text-muted">
                    {o.order_items.map((i) => i.product_title).join(', ')}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
