'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main id="main" className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-4xl font-semibold">Sorry — that didn&apos;t load</h1>
      <p className="mt-3 max-w-md text-muted">
        Please try again. If it keeps happening, contact us and mention code{' '}
        <span className="font-mono">{error.digest ?? 'unknown'}</span>.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-dark"
        >
          Try again
        </button>
        <Link href="/" className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 hover:bg-paper">
          Home
        </Link>
      </div>
    </main>
  )
}
