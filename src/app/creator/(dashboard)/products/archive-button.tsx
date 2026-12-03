'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { archiveProduct } from '@/lib/actions/creator'

export function ArchiveButton({ productId }: { productId: string }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="text-muted hover:text-danger disabled:opacity-50"
      onClick={() => {
        if (!confirm('Archive this product? It will be hidden permanently (order history is kept).')) return
        start(async () => {
          const res = await archiveProduct(productId)
          if (res?.ok) toast.success(res.message ?? 'Archived')
          else if (res) toast.error(res.error)
        })
      }}
    >
      Archive
    </button>
  )
}
