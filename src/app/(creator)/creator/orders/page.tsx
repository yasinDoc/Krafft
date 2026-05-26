"use client"

import { useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabase'
import { loadCreatorOrders } from '../../../../lib/creator-dashboard'

type OrderRow = {
  orderId: string
  title: string
  quantity: number
  priceLabel: string
  status: string
  tracking: string
}

export default function CreatorOrdersPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orders, setOrders] = useState<OrderRow[]>([])

  useEffect(() => {
    let active = true

    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        setError('Sign in to view orders.')
        setLoading(false)
        return
      }

      try {
        const result = await loadCreatorOrders(user.id)
        if (!active) return
        setOrders(result)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Could not load orders.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="space-y-2 border-b border-stone-200 pb-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Orders</p>
          <h1 className="text-3xl font-display font-semibold text-ink">Track what sold</h1>
          <p className="max-w-2xl text-sm leading-6 text-stone">This is the creator-side view for fulfillment, tracking, and status updates.</p>
        </div>

        <div className="mt-6 overflow-hidden rounded-3xl border border-stone-200">
          <div className="grid grid-cols-12 gap-4 bg-stone-50 px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-stone">
            <span className="col-span-3">Order</span>
            <span className="col-span-3">Item</span>
            <span className="col-span-1 text-center">Qty</span>
            <span className="col-span-2">Price</span>
            <span className="col-span-1">Status</span>
            <span className="col-span-2">Tracking</span>
          </div>

          <div className="divide-y divide-stone-200 bg-white">
            {loading ? (
              <div className="px-4 py-8 text-center text-sm text-stone">Loading orders…</div>
            ) : error ? (
              <div className="px-4 py-8 text-center text-sm text-destructive">{error}</div>
            ) : orders.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-stone">No orders yet.</div>
            ) : (
              orders.map((order) => (
                <div key={`${order.orderId}-${order.title}`} className="grid grid-cols-12 gap-4 px-4 py-4 text-sm text-ink">
                  <span className="col-span-3 font-medium">{order.orderId}</span>
                  <span className="col-span-3 text-stone">{order.title}</span>
                  <span className="col-span-1 text-center text-stone">{order.quantity}</span>
                  <span className="col-span-2 text-stone">{order.priceLabel}</span>
                  <span className="col-span-1">
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-terracotta">
                      {order.status}
                    </span>
                  </span>
                  <span className="col-span-2 text-stone">{order.tracking}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}