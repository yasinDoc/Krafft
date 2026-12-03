import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({
  page,
  total,
  pageSize,
  href,
}: {
  page: number
  total: number
  pageSize: number
  href: (page: number) => string
}) {
  const pages = Math.ceil(total / pageSize)
  if (pages <= 1) return null
  const cls =
    'inline-flex h-10 items-center gap-1 rounded-full border border-line bg-white px-4 text-sm hover:bg-paper aria-disabled:pointer-events-none aria-disabled:opacity-40'
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-3">
      <Link href={href(page - 1)} className={cls} aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined}>
        <ChevronLeft className="size-4" aria-hidden /> Previous
      </Link>
      <span className="text-sm text-muted">
        Page {page} of {pages}
      </span>
      <Link
        href={href(page + 1)}
        className={cls}
        aria-disabled={page >= pages}
        tabIndex={page >= pages ? -1 : undefined}
      >
        Next <ChevronRight className="size-4" aria-hidden />
      </Link>
    </nav>
  )
}
