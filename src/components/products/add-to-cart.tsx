'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Minus, Plus, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { useCart, type CartLine } from '@/components/cart/cart-provider'
import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n/client'
import { MAX_QTY_PER_ITEM } from '@/lib/pricing'

export function AddToCart({
  product,
  disabledReason,
}: {
  product: Omit<CartLine, 'quantity'>
  disabledReason?: string
}) {
  const { add, lines } = useCart()
  const t = useT()
  const router = useRouter()
  const [qty, setQty] = useState(1)
  const inCart = lines.find((l) => l.productId === product.productId)?.quantity ?? 0
  const max = Math.max(0, Math.min(product.maxQuantity, MAX_QTY_PER_ITEM) - inCart)

  if (disabledReason) {
    return (
      <Button size="lg" variant="outline" disabled className="w-full">
        {disabledReason}
      </Button>
    )
  }

  const onAdd = (goToCart: boolean) => {
    if (max <= 0) {
      toast.info(t('product.maxInCart'))
      return
    }
    add(product, Math.min(qty, max))
    if (goToCart) router.push('/checkout')
    else toast.success(t('product.added'), { action: { label: t('product.viewCart'), onClick: () => router.push('/cart') } })
    setQty(1)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted" id="qty-label">
          {t('product.quantity')}
        </span>
        <div className="inline-flex items-center rounded-full border border-line bg-white" role="group" aria-labelledby="qty-label">
          <button
            type="button"
            aria-label={t('product.decrease')}
            className="inline-flex size-10 items-center justify-center rounded-full hover:bg-paper disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
          >
            <Minus className="size-4" />
          </button>
          <output className="w-8 text-center font-medium" aria-live="polite">
            {qty}
          </output>
          <button
            type="button"
            aria-label={t('product.increase')}
            className="inline-flex size-10 items-center justify-center rounded-full hover:bg-paper disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(Math.max(1, max), q + 1))}
            disabled={qty >= max}
          >
            <Plus className="size-4" />
          </button>
        </div>
        {product.maxQuantity <= 5 && <span className="text-sm text-gold">{t('product.onlyLeft', { n: product.maxQuantity })}</span>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button size="lg" variant="dark" onClick={() => onAdd(false)}>
          <ShoppingBag aria-hidden /> {t('product.addToCart')}
        </Button>
        <Button size="lg" onClick={() => onAdd(true)}>
          {t('product.buyNow')}
        </Button>
      </div>
      {inCart > 0 && <p className="text-sm text-muted">{t('product.inCart', { n: inCart })}</p>}
    </div>
  )
}
