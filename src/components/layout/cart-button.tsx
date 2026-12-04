'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '@/components/cart/cart-provider'
import { useT } from '@/lib/i18n/client'

export function CartButton() {
  const { count, ready } = useCart()
  const t = useT()
  const label = ready && count > 0 ? t('nav.cartCount', { n: count }) : t('nav.cart')
  return (
    <Link
      href="/cart"
      aria-label={label}
      className="relative inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-paper"
    >
      <ShoppingBag className="size-5" aria-hidden />
      {ready && count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
