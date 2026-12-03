'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { RefreshCw } from 'lucide-react'

/**
 * Storefront error boundary. Renders inside the shop layout, so the header,
 * cart and footer stay usable even if a database query fails.
 */
export default function ShopError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
      <p className="eyebrow">Temporary hiccup</p>
      <h1 className="mt-3 text-4xl font-semibold">We couldn&apos;t load this right now</h1>
      <p className="mt-3 max-w-md text-muted">
        Our shelves are being restocked — please try again in a moment. Your cart is safe.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-dark"
        >
          <RefreshCw className="size-4" aria-hidden /> Try again
        </button>
        <Link href="/cart" className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 hover:bg-paper">
          View cart
        </Link>
      </div>
      {error.digest && <p className="mt-6 font-mono text-xs text-muted">Reference: {error.digest}</p>}
    </div>
  )
}
