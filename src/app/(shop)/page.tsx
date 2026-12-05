import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import Link from 'next/link'
import { ArrowRight, BadgeCheck, HandHeart, ShieldCheck, Truck } from 'lucide-react'
import { ProductGrid } from '@/components/products/product-card'
import { EmptyState } from '@/components/ui/misc'
import { getT } from '@/lib/i18n/server'
import { listProducts } from '@/lib/queries/catalog'
import { CATEGORIES } from '@/lib/site'

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const [{ products }, sp, t] = await Promise.all([listProducts({ limit: 8 }), searchParams, getT()])

  return (
    <>
      {sp.account === 'deleted' && (
        <p role="status" className="bg-sage-soft px-4 py-3 text-center text-sm text-sage">
          {t('home.accountDeleted')}
        </p>
      )}
      <section className="relative overflow-hidden bg-ink text-cream">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_90%_20%,rgb(200_168_130/0.2),transparent_60%),radial-gradient(ellipse_60%_80%_at_10%_80%,rgb(196_84_43/0.16),transparent_55%)]"
        />
        <div className="container-page relative py-20 sm:py-28">
          <p className="eyebrow text-warm">{t('home.eyebrow')}</p>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.15] font-bold sm:text-7xl sm:leading-[1.05]">
            {t('home.title.before')}
            <em className="text-accent not-italic">{t('home.title.highlight')}</em>
            {t('home.title.after')}
          </h1>
          <p className="mt-6 max-w-xl text-lg font-light text-cream/70">{t('home.lead')}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 font-medium text-white hover:bg-accent-dark"
            >
              {t('home.cta.shop')} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-12 items-center rounded-full border border-cream/25 px-7 font-medium text-cream hover:bg-cream/10"
            >
              {t('home.cta.sell')}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <ul className="container-page grid grid-cols-2 gap-6 py-6 text-sm md:grid-cols-4">
          {(
            [
              { icon: BadgeCheck, key: 'home.trust.verified' },
              { icon: ShieldCheck, key: isOnlinePaymentEnabled() ? 'home.trust.payment' : 'home.trust.cod' },
              { icon: Truck, key: 'home.trust.delivery' },
              { icon: HandHeart, key: 'home.trust.maker' },
            ] as const
          ).map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-center gap-3 text-ink-soft">
              <Icon className="size-5 shrink-0 text-accent" aria-hidden />
              {t(key)}
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page py-16">
        <h2 className="text-3xl font-semibold">{t('home.byCategory')}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.slug}
              href={`/products?category=${c.slug}`}
              className={`group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-2xl p-6 ${
                ['bg-[#efe3d4]', 'bg-[#e4ebe0]', 'bg-[#f3e1d6]'][i]
              }`}
            >
              <h3 className="text-3xl font-semibold">{t(`category.${c.slug}`)}</h3>
              <p className="mt-1 text-sm text-ink-soft">{t(`category.${c.slug}.blurb`)}</p>
              <ArrowRight
                className="absolute top-6 right-6 size-5 text-ink transition group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page pb-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-2">{t('home.justIn')}</p>
            <h2 className="text-3xl font-semibold">{t('home.newFrom')}</h2>
          </div>
          <Link href="/products" className="hidden text-sm font-medium text-accent hover:underline sm:block">
            {t('home.viewAll')}
          </Link>
        </div>
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <EmptyState
            title={t('home.empty.title')}
            description={t('home.empty.body')}
            action={{ href: '/sell', label: t('home.empty.cta') }}
          />
        )}
      </section>

      <section className="container-page mt-16">
        <div className="grid items-center gap-8 rounded-3xl bg-paper p-8 sm:p-12 md:grid-cols-2">
          <div>
            <p className="eyebrow mb-3">{t('home.creators.eyebrow')}</p>
            <h2 className="text-4xl leading-tight font-semibold">{t('home.creators.title')}</h2>
          </div>
          <div>
            <ul className="space-y-2 text-ink-soft">
              <li>{t('home.creators.point1')}</li>
              <li>{t('home.creators.point2')}</li>
              <li>{t('home.creators.point3')}</li>
            </ul>
            <Link
              href="/sell"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-medium text-cream hover:bg-ink-soft"
            >
              {t('home.creators.cta')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
