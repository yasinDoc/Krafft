'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MAX_QTY_PER_ITEM } from '@/lib/pricing'

export type CartLine = {
  productId: string
  quantity: number
  // Display snapshot only — prices are re-read from the server at checkout.
  title: string
  price: number
  image: string | null
  creatorId: string
  shopName: string
  maxQuantity: number
}

type CartContextValue = {
  lines: CartLine[]
  ready: boolean
  count: number
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void
  setQuantity: (productId: string, quantity: number) => void
  remove: (productId: string) => void
  replace: (lines: CartLine[]) => void
  clear: () => void
}

const STORAGE_KEY = 'krafft.cart.v1'
const CartContext = createContext<CartContextValue | null>(null)

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (l): l is CartLine =>
        typeof l === 'object' && l !== null && typeof l.productId === 'string' && Number.isInteger(l.quantity),
    )
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [loaded, setLoaded] = useState(false)

  // Load once on the client, and keep tabs in sync.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
    setLines(read())
    setLoaded(true)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setLines(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
  }, [lines, loaded])

  const add = useCallback<CartContextValue['add']>((line, quantity = 1) => {
    setLines((current) => {
      const cap = Math.min(line.maxQuantity, MAX_QTY_PER_ITEM)
      const existing = current.find((l) => l.productId === line.productId)
      if (existing) {
        return current.map((l) =>
          l.productId === line.productId ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, cap) } : l,
        )
      }
      return [...current, { ...line, quantity: Math.min(quantity, cap) }]
    })
  }, [])

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((current) =>
      quantity <= 0
        ? current.filter((l) => l.productId !== productId)
        : current.map((l) =>
            l.productId === productId
              ? { ...l, quantity: Math.min(quantity, l.maxQuantity, MAX_QTY_PER_ITEM) }
              : l,
          ),
    )
  }, [])

  const remove = useCallback((productId: string) => {
    setLines((current) => current.filter((l) => l.productId !== productId))
  }, [])

  const clear = useCallback(() => setLines([]), [])

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready: loaded,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      add,
      setQuantity,
      remove,
      replace: setLines,
      clear,
    }),
    [lines, loaded, add, setQuantity, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
