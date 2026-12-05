import Image from 'next/image'
import Link from 'next/link'
import { BadgeCheck, HandHeart, ShieldCheck, Truck } from 'lucide-react'
import { KanthaLotus, StitchLine } from '@/components/brand/kantha'
import { ProductGrid } from '@/components/products/product-card'
import { EmptyState } from '@/components/ui/misc'
import { cn } from '@/components/ui/utils'
import { getT } from '@/lib/i18n/server'
import { listProducts, type ProductCardData } from '@/lib/queries/catalog'
import { CATEGORIES } from '@/lib/site'
import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'

/** The "new from our creators" grid needs enough pieces to look like a collection. */
const MIN_GRID = 4

// Where each photo patch sits on the cloth, by how many photos there are.
const PATCHES: Record<number, string[]> = {
  1: ['left-[20%] top-0 w-[60%] -rotate-2'],
  2: ['left-[4%] top-[4%] w-[56%] -rotate-3', 'right-[4%] bottom-[2%] w-[50%] rotate-2'],
  3: ['left-[2%] top-[10%] w-[44%] -rotate-3', 'left-[34%] top-0 w-[38%] rotate-2 z-10', 'right-0 bottom-0 w-[42%] -rotate-1'],
}

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const [{ products }, sp, t, ...byCategory] = await Promise.all([
    listProducts({ limit: 8 }),
    searchParams,
    getT(),
    ...CATEGORIES.map((c) => listProducts({ category: c.slug, limit: 1 })),
  ])
  const photographed = products.filter((p) => p.images[0]).slice(0, 3)

  return (
    <>
      {sp.account === 'deleted' && (
        <p role="status" className="bg-sage-soft px-4 py-3 text-center text-sm text-sage">
          {t('home.accountDeleted')}
        </p>
      )}

      <section className="kantha-neel text-thread">
        <div className="container-page grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm text-turmeric">{t('home.eyebrow')}</p>
            <h1 className="mt-4 max-w-2xl text-5xl leading-[1.1] font-bold text-white sm:text-7xl sm:leading-[1.04]">
              {t('home.title.before')}
              {t('home.title.highlight')}
              {t('home.title.after')}
            </h1>
            <StitchLine sew className="mt-5 max-w-sm text-accent" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-thread/80">{t('home.lead')}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-12 items-center rounded-full bg-accent px-7 font-medium text-white hover:bg-accent-dark"
              >
                {t('home.cta.shop')}
              </Link>
              <Link
                href="/sell"
                className="inline-flex h-12 items-center rounded-full border border-thread/30 px-7 font-medium text-thread hover:bg-thread/10"
              >
                {t('home.cta.sell')}
              </Link>
            </div>
          </div>

          <HeroCloth photos={photographed} />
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
          {CATEGORIES.map((c, i) => {
            const photo = byCategory[i]?.products[0]
            const src = photo?.images[0]
            return (
              <Link
                key={c.slug}
                href={`/products?category=${c.slug}`}
                className={cn(
                  'group relative flex min-h-56 flex-col justify-end overflow-hidden rounded-2xl p-6',
                  src ? 'text-white' : 'kantha-paper text-ink',
                )}
              >
                {src ? (
                  <>
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-neel/90 via-neel/40 to-transparent" />
                  </>
                ) : (
                  <KanthaLotus className="absolute -top-6 -right-6 size-40 text-accent/35" />
                )}
                <h3 className="relative text-3xl font-semibold">{t(`category.${c.slug}`)}</h3>
                <p className={cn('relative mt-1 text-sm', src ? 'text-white/85' : 'text-ink-soft')}>
                  {t(`category.${c.slug}.blurb`)}
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {products.length >= MIN_GRID && (
        <section className="container-page pb-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="text-3xl font-semibold">{t('home.newFrom')}</h2>
            <Link href="/products" className="text-sm font-medium text-accent hover:underline">
              {t('home.viewAll')}
            </Link>
          </div>
          <ProductGrid products={products} />
        </section>
      )}
      {products.length === 0 && (
        <section className="container-page pb-8">
          <EmptyState
            title={t('home.empty.title')}
            description={t('home.empty.body')}
            action={{ href: '/sell', label: t('home.empty.cta') }}
          />
        </section>
      )}

      <section className="container-page mt-16">
        <div className="kantha-paper grid items-center gap-8 rounded-3xl p-8 sm:p-12 md:grid-cols-2">
          <h2 className="text-4xl leading-tight font-semibold">{t('home.creators.title')}</h2>
          <div>
            <ul className="space-y-2 text-ink-soft">
              <li>{t('home.creators.point1')}</li>
              <li>{t('home.creators.point2')}</li>
              <li>{t('home.creators.point3')}</li>
            </ul>
            <Link
              href="/sell"
              className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 font-medium text-cream hover:bg-ink-soft"
            >
              {t('home.creators.cta')}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

/** Creators' newest photos, stitched onto the cloth like patches. A lotus until there are photos. */
function HeroCloth({ photos }: { photos: ProductCardData[] }) {
  if (photos.length === 0) {
    return <KanthaLotus className="mx-auto hidden w-full max-w-sm text-turmeric/70 lg:block" />
  }
  const spots = PATCHES[photos.length]!
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-lg">
      {photos.map((p, i) => (
        <Link
          key={p.id}
          href={`/products/${p.id}`}
          aria-label={`${p.title}, ${p.creator.shop_name}`}
          className={cn(
            'stitched absolute aspect-[4/5] overflow-hidden rounded-md bg-neel-soft shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)] transition-transform duration-300 hover:rotate-0',
            spots[i],
          )}
        >
          <Image src={p.images[0]!} alt={p.image_alts?.[0] || p.title} fill sizes="(min-width: 1024px) 24vw, 50vw" className="object-cover" priority={i === 0} />
        </Link>
      ))}
    </div>
  )
}
