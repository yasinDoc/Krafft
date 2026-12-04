'use client'

import { useActionState, useTransition } from 'react'
import { toast } from 'sonner'
import { FormMessage, Input, SubmitButton } from '@/components/ui/form'
import { adminCancelOrder, adminMarkDelivered, markRefunded } from '@/lib/actions/admin'
import type { ActionState } from '@/lib/errors'

export function CancelOrderButton({ orderId, paid }: { orderId: string; paid: boolean }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-full border border-danger/30 px-3 py-1 text-xs text-danger hover:bg-danger-soft disabled:opacity-50"
      onClick={() => {
        const msg = paid
          ? 'Cancel this PAID order? Stock is released and it moves to "Needs refund" until you send the refund in SSLCommerz and record it.'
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

export function MarkRefundedForm({ orderId }: { orderId: string }) {
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    // The row leaves its list on success, so confirm with a toast before it unmounts.
    const result = await markRefunded(prev, formData)
    if (result?.ok) toast.success(result.message ?? 'Saved.')
    return result
  }, null)
  return (
    <form action={action} className="mt-3 flex flex-wrap items-start gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <Input name="reference" placeholder="SSLCommerz refund reference" aria-label="Refund reference" className="h-9 max-w-xs" required />
      <SubmitButton size="sm" variant="dark" pendingText="Saving…">
        Mark refunded
      </SubmitButton>
      <div className="w-full">
        <FormMessage state={state && !state.ok ? state : null} />
      </div>
    </form>
  )
}
