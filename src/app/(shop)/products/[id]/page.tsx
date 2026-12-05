import Image from 'next/image'
import { ShopMark } from '@/components/brand/kantha'
import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MapPin, ShieldCheck, Truck } from 'lucide-react'
import { AddToCart } from '@/components/products/add-to-cart'
import { Gallery } from '@/components/products/gallery'
import { ProductGrid } from '@/components/products/product-card'
import { Stars } from '@/components/products/stars'
import { getViewer } from '@/lib/auth'
import { siteUrl } from '@/lib/env'
import { formatDate, formatTk } from '@/lib/format'
import { SHIPPING_AREAS } from '@/lib/pricing'
import { getT } from '@/lib/i18n/server'
import { getProduct, getProductReviews, listProducts } from '@/lib/queries/catalog'
import { categoryLabel } from '@/lib/site'

type Creator = {
  user_id: string
  username: string
  shop_name: string
  location: string | null
  bio: string | null
  avatar_url: string | null
}

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const product = await getProduct((await params).id)
  if (!product) return { title: 'Product not found' }
  const creator = product.creator as unknown as Creator
  const description = (product.description ?? `Handmade by ${creator.shop_name}`).slice(0, 160)
  return {
    title: product.title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: { title: product.title, description, images: product.images.slice(0, 1) },
  }
}

export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) notFound()
  const creator = product.creator as unknown as Creator

  const [{ reviews, rating }, more, viewer, requestHeaders, t] = await Promise.all([
    getProductReviews(product.id),
    listProducts({ creatorId: creator.user_id, limit: 5 }),
    getViewer(),
    headers(),
    getT(),
  ])
  const moreFromShop = more.products.filter((p) => p.id !== product.id).slice(0, 4)

  const isOwn = viewer?.id === creator.user_id
  const purchasable = product.status === 'active' && product.stock > 0
  const disabledReason = isOwn
    ? t('product.yours')
    : product.status === 'archived' || product.status === 'draft' || product.status === 'paused'
      ? t('product.unavailable')
      : !purchasable
        ? t('product.soldOut')
        : undefined

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description ?? undefined,
    image: product.images,
    category: categoryLabel(product.category),
    brand: { '@type': 'Brand', name: creator.shop_name },
    offers: {
      '@type': 'Offer',
      url: `${siteUrl()}/products/${product.id}`,
      priceCurrency: 'BDT',
      price: Number(product.price),
      availability: purchasable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(rating && rating.count > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating.average, reviewCount: rating.count } }
      : {}),
  }

  return (
    <div className="container-page py-8">
      <script
        type="application/ld+json"
        nonce={requestHeaders.get('x-nonce') ?? undefined}
        // JSON-LD: escape '<' so user content can't close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link href="/products" className="hover:text-accent">
          {t('product.shop')}
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/products?category=${product.category}`} className="hover:text-accent">
          {t(`category.${product.category}`)}
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <Gallery images={product.images} title={product.title} alts={product.image_alts} />

        <div className="lg:py-4">
          <Link href={`/shop/${creator.username}`} className="eyebrow hover:underline">
            {creator.shop_name}
          </Link>
          <h1 className="mt-3 text-4xl leading-tight font-semibold">{product.title}</h1>
          {rating && rating.count > 0 && (
            <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-muted">
              <Stars value={rating.average} /> {t('product.reviewsCount', { avg: rating.average, n: rating.count })}
            </a>
          )}
          <p className="mt-5 text-3xl font-medium">{formatTk(product.price)}</p>

          <div className="mt-8">
            <AddToCart
              disabledReason={disabledReason}
              product={{
                productId: product.id,
                title: product.title,
                price: Number(product.price),
                image: product.images[0] ?? null,
                creatorId: creator.user_id,
                shopName: creator.shop_name,
                maxQuantity: product.stock,
              }}
            />
          </div>

          <ul className="mt-8 space-y-3 border-y border-line py-6 text-sm text-ink-soft">
            <li className="flex gap-3">
              <Truck className="size-5 shrink-0 text-accent" aria-hidden />
              {t('product.delivery', {
                inside: formatTk(SHIPPING_AREAS.inside_dhaka.fee),
                insideEta: SHIPPING_AREAS.inside_dhaka.eta,
                outside: formatTk(SHIPPING_AREAS.outside_dhaka.fee),
                outsideEta: SHIPPING_AREAS.outside_dhaka.eta,
              })}
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="size-5 shrink-0 text-accent" aria-hidden />
              {t(isOnlinePaymentEnabled() ? 'product.payment' : 'product.paymentCod')}{' '}
              <Link href="/refunds" className="underline">
                {t('product.returns')}
              </Link>
            </li>
          </ul>

          {product.description && (
            <div className="mt-8">
              <h2 className="font-sans text-sm font-semibold tracking-wider uppercase">{t('product.about')}</h2>
              <p className="mt-3 leading-7 whitespace-pre-line text-ink-soft">{product.description}</p>
            </div>
          )}

          <Link href={`/shop/${creator.username}`} className="card mt-8 flex items-start gap-4 p-5 hover:border-ink/20">
            {creator.avatar_url ? (
              <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-paper">
                <Image src={creator.avatar_url} alt="" fill sizes="48px" className="object-cover" />
              </span>
            ) : (
              <ShopMark name={creator.shop_name} className="size-12 shrink-0 [--stitch-inset:4px]" textClassName="text-xl" />
            )}
            <div>
              <p className="text-xs text-muted">{t('product.madeBy')}</p>
              <p className="font-medium">{creator.shop_name}</p>
              {creator.location && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                  <MapPin className="size-3.5" aria-hidden /> {creator.location}
                </p>
              )}
              {creator.bio && <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{creator.bio}</p>}
            </div>
          </Link>
        </div>
      </div>

      <section id="reviews" className="mt-20 scroll-mt-24">
        <h2 className="text-2xl font-semibold">{t('product.reviews')}</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-muted">{t('product.noReviews')}</p>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} />
                  <span className="text-xs text-muted">{formatDate(r.created_at)}</span>
                </div>
                {r.comment && <p className="mt-3 text-sm leading-6 text-ink-soft">{r.comment}</p>}
                <p className="mt-3 text-xs font-medium text-muted">{r.reviewer_name} · {t('product.verified')}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {moreFromShop.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 text-2xl font-semibold">{t('product.moreFrom', { shop: creator.shop_name })}</h2>
          <ProductGrid products={moreFromShop} />
        </section>
      )}
    </div>
  )
}
