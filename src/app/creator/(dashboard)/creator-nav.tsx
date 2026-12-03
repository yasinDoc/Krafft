'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Package, Settings, ShoppingCart, Wallet } from 'lucide-react'
import { cn } from '@/components/ui/utils'

const LINKS = [
  { href: '/creator', label: 'Overview', icon: LayoutDashboard },
  { href: '/creator/products', label: 'Products', icon: Package },
  { href: '/creator/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/creator/earnings', label: 'Earnings', icon: Wallet },
  { href: '/creator/settings', label: 'Settings', icon: Settings },
]

export function CreatorNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Creator" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === '/creator' ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition',
              active ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-paper',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
