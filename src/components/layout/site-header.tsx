import Link from 'next/link'
import { Search } from 'lucide-react'
import { getViewer } from '@/lib/auth'
import { getT } from '@/lib/i18n/server'
import { CATEGORIES } from '@/lib/site'
import { CartButton } from './cart-button'
import { LanguageToggle } from './language-toggle'
import { Logo } from './logo'
import { MobileMenu, UserMenu } from './menus'

export async function SiteHeader() {
  const [viewer, t] = await Promise.all([getViewer(), getT()])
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
        <Link href="/" aria-label={t('nav.home')} className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label={t('nav.categories')} className="ml-6 hidden items-center gap-6 text-sm lg:flex">
          <Link href="/products" className="text-ink-soft hover:text-accent">
            {t('nav.shopAll')}
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="text-ink-soft hover:text-accent">
              {t(`category.${c.slug}`)}
            </Link>
          ))}
        </nav>

        <form action="/products" role="search" className="ml-auto hidden max-w-xs flex-1 md:block">
          <label htmlFor="site-search" className="sr-only">
            {t('nav.searchLabel')}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder={t('nav.searchPlaceholder')}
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
              {t('nav.sell')}
            </Link>
          )}
          {user ? (
            <UserMenu user={user} />
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-paper sm:inline-flex"
            >
              {t('nav.signIn')}
            </Link>
          )}
          <LanguageToggle className="hidden sm:inline-flex" />
          <CartButton />
        </div>
      </div>
      {/* Phones: search is the main way into a shop, so it stays visible. */}
      <form action="/products" role="search" className="container-page pb-3 md:hidden">
        <label htmlFor="site-search-mobile" className="sr-only">
          {t('nav.searchLabel')}
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="site-search-mobile"
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder={t('nav.searchPlaceholder')}
            className="h-10 w-full rounded-full border border-line bg-white pr-4 pl-10 text-base outline-none focus:border-accent focus:ring-3 focus:ring-accent/15"
          />
        </div>
      </form>
    </header>
  )
}
