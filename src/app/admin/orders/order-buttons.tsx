'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { adminCancelOrder, adminMarkDelivered } from '@/lib/actions/admin'

export function CancelOrderButton({ orderId, paid }: { orderId: string; paid: boolean }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-full border border-danger/30 px-3 py-1 text-xs text-danger hover:bg-danger-soft disabled:opacity-50"
      onClick={() => {
        const msg = paid
          ? 'Cancel this PAID order? Stock is released and the order is marked refunded — you must refund it in SSLCommerz.'
          : 'Cancel this order and release stock?'
        if (!confirm(msg)) return
        start(async () => {
          const res = await adminCancelOrder(orderId)
          if (res?.ok) toast.success(res.message ?? 'Cancelled')
          else if (res) toast.error(res.error)
        })
      }}
    >
      Cancel
    </button>
  )
}

export function MarkDeliveredButton({ itemId }: { itemId: string }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-full border border-line bg-white px-3 py-1 text-xs hover:bg-cream disabled:opacity-50"
      onClick={() => {
        if (!confirm('Mark this item as delivered? Creator earnings become available.')) return
        start(async () => {
          const res = await adminMarkDelivered(itemId)
          if (res?.ok) toast.success(res.message ?? 'Done')
          else if (res) toast.error(res.error)
        })
      }}
    >
      Mark delivered
    </button>
  )
}
