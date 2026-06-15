'use client'

import { useEffect, useState } from 'react'
import { loadCreatorOrders } from '../../../../lib/creator-dashboard'
import { supabase } from '../../../../lib/supabase'
import { Button } from '../../../../components/ui/button'
import { Badge } from '../../../../components/ui/badge'
import { Input } from '../../../../components/ui/input'

type OrderItem = {
  orderId: string
  productId: string
  title: string
  quantity: number
  priceLabel: string
  status: string
  tracking: string
}

export default function CreatorOrdersPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [filteredOrders, setFilteredOrders] = useState<OrderItem[]>([])
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({})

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
        const data = await loadCreatorOrders(user.id)
        if (!active) return
        setOrders(data)
        setFilteredOrders(data)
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

  useEffect(() => {
    if (filterStatus === 'all') {
      setFilteredOrders(orders)
    } else {
      setFilteredOrders(orders.filter((order) => order.status === filterStatus))
    }
  }, [filterStatus, orders])

  const handleTrackingUpdate = async (orderId: string) => {
    const trackingNumber = trackingInputs[orderId]
    if (!trackingNumber?.trim()) return

    try {
      const supabaseAny = supabase as any
      const { error } = await supabaseAny
        .from('orders')
        .update({ tracking: trackingNumber, status: 'shipped' })
        .eq('id', orderId)

      if (error) throw error

      // Update local state
      setOrders((prev) =>
        prev.map((order) =>
          order.orderId === orderId ? { ...order, tracking: trackingNumber, status: 'shipped' } : order,
        ),
      )
      setTrackingInputs((prev) => ({ ...prev, [orderId]: '' }))
    } catch (err) {
      console.error('Failed to update tracking:', err)
    }
  }

  const statusOptions = ['all', 'pending', 'shipped', 'delivered']
  const statusBadgeColor: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    shipped: 'bg-blue-100 text-blue-800',
    delivered: 'bg-green-100 text-green-800',
    unknown: 'bg-gray-100 text-gray-800',
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="space-y-2 border-b border-stone-200 pb-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Orders</p>
          <h1 className="text-3xl font-display font-semibold text-ink">Track what sold</h1>
          <p className="max-w-2xl text-sm leading-6 text-stone">
            See all orders for your products, update tracking numbers, and mark items as shipped.
          </p>
        </div>

        {loading ? (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-sm text-stone">
            Loading orders…
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-center text-sm text-stone">
            <p className="font-medium">No orders yet</p>
            <p className="mt-1 text-xs">Orders from buyers will appear here once they purchase your products.</p>
          </div>
        ) : (
          <>
            {/* Filter Tabs */}
            <div className="mt-6 flex flex-wrap gap-2">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`rounded-full px-4 py-2 text-sm font-medium uppercase tracking-wider transition-colors ${
                    filterStatus === status
                      ? 'bg-terracotta text-white'
                      : 'bg-stone-100 text-stone hover:bg-stone-200'
                  }`}
                >
                  {status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}
                  {filterStatus === status && ` (${filteredOrders.length})`}
                </button>
              ))}
            </div>

            {/* Orders Grid */}
            <div className="mt-6 space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={`${order.orderId}-${order.productId}`}
                  className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6"
                >
                  <div className="grid gap-4 sm:grid-cols-[1.5fr_0.5fr_0.7fr_auto]">
                    {/* Product Info */}
                    <div>
                      <p className="font-medium text-ink">{order.title}</p>
                      <p className="mt-1 text-sm text-stone">Order ID: {order.orderId.slice(0, 8)}</p>
                      <p className="text-sm text-stone">{order.quantity} unit{order.quantity !== 1 ? 's' : ''} × {order.priceLabel}</p>
                    </div>

                    {/* Quantity */}
                    <div className="flex flex-col justify-center">
                      <p className="text-xs uppercase tracking-wider text-stone">Qty</p>
                      <p className="mt-1 text-lg font-semibold text-ink">{order.quantity}</p>
                    </div>

                    {/* Status */}
                    <div className="flex flex-col justify-center">
                      <p className="text-xs uppercase tracking-wider text-stone">Status</p>
                      <Badge className={`mt-2 w-fit text-xs font-medium capitalize ${
                        statusBadgeColor[order.status] || statusBadgeColor.unknown
                      }`}>
                        {order.status}
                      </Badge>
                    </div>

                    {/* Tracking Action */}
                    <div className="flex flex-col justify-center gap-2">
                      {order.status === 'pending' ? (
                        <div className="flex gap-1">
                          <Input
                            placeholder="Tracking #"
                            value={trackingInputs[order.orderId] || ''}
                            onChange={(e) =>
                              setTrackingInputs((prev) => ({
                                ...prev,
                                [order.orderId]: e.target.value,
                              }))
                            }
                            className="w-24 text-xs"
                          />
                          <Button
                            size="sm"
                            onClick={() => handleTrackingUpdate(order.orderId)}
                            disabled={!trackingInputs[order.orderId]?.trim()}
                          >
                            Ship
                          </Button>
                        </div>
                      ) : order.tracking ? (
                        <div className="rounded-lg bg-stone-50 p-2">
                          <p className="text-xs text-stone">Tracking:</p>
                          <p className="font-mono text-sm font-medium text-ink">{order.tracking}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-stone">—</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}