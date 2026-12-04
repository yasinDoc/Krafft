import Link from 'next/link'
import { Search } from 'lucide-react'
import { getViewer } from '@/lib/auth'
import { CATEGORIES } from '@/lib/site'
import { CartButton } from './cart-button'
import { Logo } from './logo'
import { MobileMenu, UserMenu } from './menus'

export async function SiteHeader() {
  const viewer = await getViewer()
  const user = viewer
    ? {
        name: viewer.profile.full_name ?? viewer.email,
        isCreator: Boolean(viewer.creator),
        isAdmin: viewer.profile.role === 'admin',
      }
    : null

  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/75">
      <div className="container-page flex h-16 items-center gap-4">
        <MobileMenu user={user} />
        <Link href="/" aria-label="Krafft home" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Categories" className="ml-6 hidden items-center gap-6 text-sm lg:flex">
          <Link href="/products" className="text-ink-soft hover:text-accent">
            Shop all
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="text-ink-soft hover:text-accent">
              {c.label}
            </Link>
          ))}
        </nav>

        <form action="/products" role="search" className="ml-auto hidden max-w-xs flex-1 md:block">
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search kantha, soap, earrings…"
              className="h-10 w-full rounded-full border border-line bg-white pr-4 pl-10 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-accent/15"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {!user?.isCreator && (
            <Link
              href="/sell"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft hover:text-accent xl:inline-flex"
            >
              Sell on Krafft
            </Link>
          )}
          {user ? (
            <UserMenu user={user} />
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-paper sm:inline-flex"
            >
              Sign in
            </Link>
          )}
          <CartButton />
        </div>
      </div>
    </header>
  )
}
