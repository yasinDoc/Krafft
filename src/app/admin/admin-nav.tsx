'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/components/ui/utils'

const LINKS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/creators', label: 'Creators' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/payouts', label: 'Payouts' },
  { href: '/admin/activity', label: 'Activity' },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto">
      {LINKS.map((l) => {
        const active = l.href === '/admin' ? pathname === l.href : pathname.startsWith(l.href)
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-sm',
              active ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-paper',
            )}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
