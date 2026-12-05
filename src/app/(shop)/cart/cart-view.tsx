'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useSyncedCart } from '@/components/cart/use-synced-cart'
import { EmptyState, Skeleton } from '@/components/ui/misc'
import { formatTk } from '@/lib/format'
import { useT } from '@/lib/i18n/client'
import { cartTotals, MAX_QTY_PER_ITEM, SHIPPING_AREAS } from '@/lib/pricing'

export function CartView() {
  const { lines, ready, synced, setQuantity, remove } = useSyncedCart()
  const t = useT()

  // Show the saved cart straight away; prices are re-checked in the background.
  if (!ready) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title={t('cart.empty.title')}
        description={t('cart.empty.body')}
        action={{ href: '/products', label: t('cart.empty.cta') }}
      />
    )
  }

  const totals = cartTotals(lines, 'inside_dhaka')
  const shops = [...new Set(lines.map((l) => l.shopName))]

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {lines.map((line) => (
          <li key={line.productId} className="flex gap-4 p-4 sm:p-5">
            <Link
              href={`/products/${line.productId}`}
              className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-paper"
            >
              {line.image && <Image src={line.image} alt="" fill sizes="96px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/products/${line.productId}`} className="line-clamp-2 font-medium hover:text-accent">
                    {line.title}
                  </Link>
                  <p className="text-sm text-muted">{line.shopName}</p>
                </div>
                <p className="font-medium whitespace-nowrap">{formatTk(line.price * line.quantity)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-3">
                <div className="inline-flex items-center rounded-full border border-line">
                  <button
                    type="button"
                    aria-label={`${t('product.decrease')}: ${line.title}`}
                    onClick={() => setQuantity(line.productId, line.quantity - 1)}
                    className="inline-flex size-9 items-center justify-center rounded-full hover:bg-paper"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm" aria-live="polite">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`${t('product.increase')}: ${line.title}`}
                    onClick={() => setQuantity(line.productId, line.quantity + 1)}
                    disabled={line.quantity >= Math.min(line.maxQuantity, MAX_QTY_PER_ITEM)}
                    className="inline-flex size-9 items-center justify-center rounded-full hover:bg-paper disabled:opacity-40"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(line.productId)}
                  className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden /> {t('cart.remove')}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="card h-fit p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-semibold">{t('cart.summary')}</h2>
        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.subtotal')}</dt>
            <dd>{formatTk(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">
              {shops.length === 1 ? t('cart.deliveryFromOne') : t('cart.deliveryFrom', { n: shops.length })}
            </dt>
            <dd>{t('cart.from', { amount: formatTk(totals.shipping) })}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          {t('cart.shipNote', {
            inside: formatTk(SHIPPING_AREAS.inside_dhaka.fee),
            outside: formatTk(SHIPPING_AREAS.outside_dhaka.fee),
          })}
        </p>
        {synced ? (
          <Link
            href="/checkout"
            className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-accent font-medium text-white hover:bg-accent-dark"
          >
            {t('cart.checkout')}
          </Link>
        ) : (
          <p
            role="status"
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent/60 font-medium text-white"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden /> {t('cart.checking')}
          </p>
        )}
        <Link href="/products" className="mt-3 block text-center text-sm text-muted hover:text-ink">
          {t('cart.continue')}
        </Link>
      </aside>
    </div>
  )
}
