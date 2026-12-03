'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Menu, X } from 'lucide-react'
import { signOut } from '@/lib/actions/auth'
import { CATEGORIES } from '@/lib/site'

type MenuUser = { name: string; isCreator: boolean; isAdmin: boolean } | null

function useCloseOnNavigate(close: () => void) {
  const pathname = usePathname()
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current !== pathname) {
      last.current = pathname
      close()
    }
  }, [pathname, close])
}

export function UserMenu({ user }: { user: NonNullable<MenuUser> }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useCloseOnNavigate(close)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const first = user.name.split(/[\s@]/)[0]
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-paper"
      >
        Hi, {first}
        <ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-[var(--shadow-card)]">
          <MenuLink href="/orders">My orders</MenuLink>
          <MenuLink href="/account">Account</MenuLink>
          {user.isCreator ? (
            <MenuLink href="/creator">Creator dashboard</MenuLink>
          ) : (
            <MenuLink href="/sell">Sell on Krafft</MenuLink>
          )}
          {user.isAdmin && <MenuLink href="/admin">Admin</MenuLink>}
          <form action={signOut} className="mt-1 border-t border-line pt-1">
            <button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-paper">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link role="menuitem" href={href} className="block rounded-lg px-3 py-2 text-sm hover:bg-paper">
      {children}
    </Link>
  )
}

export function MobileMenu({ user }: { user: MenuUser }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useCloseOnNavigate(close)

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        className="-ml-2 inline-flex size-10 items-center justify-center rounded-full hover:bg-paper lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu className="size-5" aria-hidden />
      </button>
      {open &&
        // Portal: the sticky header uses backdrop-filter, which would trap a fixed overlay inside it.
        createPortal(
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <nav className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col gap-1 overflow-y-auto bg-cream p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-2xl font-bold">
                Krafft<span className="text-accent">.</span>
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-full hover:bg-paper"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <form action="/products" role="search" className="mb-3">
              <input
                name="q"
                type="search"
                aria-label="Search products"
                placeholder="Search…"
                className="field-input rounded-full"
              />
            </form>
            <MobileLink href="/products">Shop all</MobileLink>
            {CATEGORIES.map((c) => (
              <MobileLink key={c.slug} href={`/products?category=${c.slug}`}>
                {c.label}
              </MobileLink>
            ))}
            <hr className="my-3" />
            {user ? (
              <>
                <MobileLink href="/orders">My orders</MobileLink>
                <MobileLink href="/account">Account</MobileLink>
                {user.isCreator ? (
                  <MobileLink href="/creator">Creator dashboard</MobileLink>
                ) : (
                  <MobileLink href="/sell">Sell on Krafft</MobileLink>
                )}
                {user.isAdmin && <MobileLink href="/admin">Admin</MobileLink>}
                <form action={signOut}>
                  <button className="w-full rounded-lg px-3 py-2.5 text-left text-muted hover:bg-paper">Sign out</button>
                </form>
              </>
            ) : (
              <>
                <MobileLink href="/login">Sign in</MobileLink>
                <MobileLink href="/signup">Create account</MobileLink>
                <MobileLink href="/sell">Sell on Krafft</MobileLink>
              </>
            )}
          </nav>
        </div>,
        document.body,
      )}
    </>
  )
}

function MobileLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-lg px-3 py-2.5 text-[15px] hover:bg-paper">
      {children}
    </Link>
  )
}
