'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useState, useTransition } from 'react'
import { Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FormMessage, SubmitButton, Textarea } from '@/components/ui/form'
import { cn } from '@/components/ui/utils'
import { cancelOrder, payOrder, submitReview } from '@/lib/actions/orders'
import { formatDateTime } from '@/lib/format'

export function OrderActions({
  orderId,
  canPay,
  canCancel,
  expiresAt,
}: {
  orderId: string
  canPay: boolean
  canCancel: boolean
  expiresAt: string | null
}) {
  const router = useRouter()
  const [pending, start] = useTransition()

  const pay = () =>
    start(async () => {
      const res = await payOrder(orderId)
      if (res?.ok && res.data) window.location.assign(res.data.redirectUrl)
      else if (res && !res.ok) toast.error(res.error)
    })

  const cancel = () => {
    if (!confirm('Cancel this order? Reserved items will be released.')) return
    start(async () => {
      const res = await cancelOrder(orderId)
      if (res?.ok) {
        toast.success(res.message ?? 'Order cancelled')
        router.refresh()
      } else if (res) toast.error(res.error)
    })
  }

  return (
    <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
      <p className="text-sm text-muted">
        {canPay && expiresAt ? `Complete payment by ${formatDateTime(expiresAt)} to keep your items.` : 'Changed your mind?'}
      </p>
      <div className="flex gap-2">
        {canCancel && (
          <Button variant="outline" onClick={cancel} disabled={pending}>
            Cancel order
          </Button>
        )}
        {canPay && (
          <Button onClick={pay} disabled={pending}>
            Pay now
          </Button>
        )}
      </div>
    </div>
  )
}

export function ReviewForm({
  productId,
  existing,
}: {
  productId: string
  existing: { rating: number; comment: string | null } | null
}) {
  const [state, action] = useActionState(submitReview, null)
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [open, setOpen] = useState(!existing)

  if (!open) {
    return (
      <div className="mt-4 flex items-center justify-between rounded-xl bg-paper px-4 py-3 text-sm">
        <span>You rated this {existing?.rating}/5.</span>
        <button type="button" onClick={() => setOpen(true)} className="text-accent hover:underline">
          Edit review
        </button>
      </div>
    )
  }

  return (
    <form action={action} className="mt-4 space-y-3 rounded-xl bg-paper p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="text-sm font-medium">How was it?</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              aria-pressed={rating === n}
              onClick={() => setRating(n)}
              className="rounded p-0.5"
            >
              <Star className={cn('size-6', n <= rating ? 'fill-gold text-gold' : 'text-muted')} aria-hidden />
            </button>
          ))}
        </div>
      </fieldset>
      <Textarea
        name="comment"
        defaultValue={existing?.comment ?? ''}
        placeholder="Tell other buyers about the quality, packaging and delivery (optional)"
        className="min-h-20 bg-white"
        maxLength={2000}
        aria-label="Review"
      />
      <FormMessage state={state} />
      <SubmitButton size="sm" disabled={rating === 0} pendingText="Saving…">
        {existing ? 'Update review' : 'Post review'}
      </SubmitButton>
    </form>
  )
}
