'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { adminSetProductStatus } from '@/lib/actions/admin'

export function ProductModerationButtons({ productId, status }: { productId: string; status: string }) {
  const [pending, start] = useTransition()
  const run = (next: 'paused' | 'archived', question: string) => {
    if (!confirm(question)) return
    start(async () => {
      const res = await adminSetProductStatus(productId, next)
      if (res?.ok) toast.success(res.message ?? 'Done')
      else if (res) toast.error(res.error)
    })
  }
  return (
    <span className="inline-flex gap-2">
      {status === 'active' && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run('paused', 'Pause this listing? The creator can re-activate it.')}
          className="rounded-full border border-line px-3 py-1 text-xs hover:bg-paper disabled:opacity-50"
        >
          Pause
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => run('archived', 'Remove this listing permanently? The creator cannot relist it.')}
        className="rounded-full border border-danger/30 px-3 py-1 text-xs text-danger hover:bg-danger-soft disabled:opacity-50"
      >
        Remove
      </button>
    </span>
  )
}
