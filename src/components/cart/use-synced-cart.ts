'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { refreshCart } from '@/lib/actions/orders'
import { useT } from '@/lib/i18n/client'
import { useCart } from './cart-provider'

/**
 * Re-reads price/stock for every cart line from the server once the cart has
 * loaded, drops unavailable items and clamps quantities to stock.
 */
export function useSyncedCart() {
  const cart = useCart()
  const t = useT()
  const [done, setDone] = useState(false)
  const ran = useRef(false)
  const { ready, lines, replace } = cart

  useEffect(() => {
    if (!ready || ran.current || lines.length === 0) return
    ran.current = true
    refreshCart(lines.map((l) => l.productId))
      .then((fresh) => {
        const byId = new Map(fresh.map((p) => [p.id, p]))
        const removed: string[] = []
        const changed: string[] = []
        const next = lines.flatMap((line) => {
          const p = byId.get(line.productId)
          if (!p || !p.available) {
            removed.push(line.title)
            return []
          }
          const quantity = Math.min(line.quantity, p.stock)
          if (p.price !== line.price || quantity !== line.quantity) changed.push(p.title)
          return [
            {
              ...line,
              title: p.title,
              price: p.price,
              image: p.image,
              creatorId: p.creatorId,
              shopName: p.shopName,
              maxQuantity: p.stock,
              quantity,
            },
          ]
        })
        if (removed.length) toast.warning(t('cart.unavailable', { items: removed.join(', ') }))
        if (changed.length) toast.info(t('cart.updated', { items: changed.join(', ') }))
        replace(next)
      })
      .catch(() => toast.error(t('cart.refreshFailed')))
      .finally(() => setDone(true))
  }, [ready, lines, replace, t])

  // Nothing to refresh when the cart starts empty.
  const synced = ready && (done || lines.length === 0)
  return { ...cart, synced }
}
