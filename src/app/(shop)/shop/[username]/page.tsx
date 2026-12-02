import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { BadgeCheck, MapPin } from 'lucide-react'
import { ProductGrid } from '@/components/products/product-card'
import { EmptyState } from '@/components/ui/misc'
import { Pagination } from '@/components/ui/pagination'
import { formatDate } from '@/lib/format'
import { getShop, listProducts } from '@/lib/queries/catalog'

export async function generateMetadata({ params }: PageProps<'/shop/[username]'>): Promise<Metadata> {
  const shop = await getShop((await params).username)
  if (!shop) return { title: 'Shop not found' }
  return {
    title: shop.shop_name,
    description: shop.bio?.slice(0, 160) ?? `Handmade pieces by ${shop.shop_name} on Krafft.`,
    alternates: { canonical: `/shop/${shop.username}` },
  }
}

export default async function ShopPage({ params, searchParams }: PageProps<'/shop/[username]'>) {
  const [{ username }, sp] = await Promise.all([params, searchParams])
  const shop = await getShop(username)
  if (!shop) notFound()

  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  const { products, total, pageSize } = await listProducts({ creatorId: shop.user_id, page })

  return (
    <>
      <div className="relative h-48 bg-paper sm:h-64">
        {shop.banner_url && (
          <Image src={shop.banner_url} alt="" fill priority sizes="100vw" className="object-cover" />
        )}
      </div>
      <div className="container-page">
        <div className="-mt-12 flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-full border-4 border-cream bg-accent-soft">
            {shop.avatar_url ? (
              <Image src={shop.avatar_url} alt={shop.shop_name} fill sizes="96px" className="object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center font-display text-4xl font-semibold text-accent">
                {shop.shop_name.charAt(0)}
              </span>
            )}
          </div>
          <div className="pb-1">
            <h1 className="flex items-center gap-2 text-4xl font-semibold">
              {shop.shop_name}
              <BadgeCheck className="size-6 text-sage" aria-label="Verified creator" />
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted">
              {shop.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {shop.location}
                </span>
              )}
              <span>On Krafft since {formatDate(shop.created_at)}</span>
            </p>
          </div>
        </div>
        {shop.bio && <p className="mt-6 max-w-2xl leading-7 whitespace-pre-line text-ink-soft">{shop.bio}</p>}

        <div className="mt-12">
          {products.length > 0 ? (
            <>
              <ProductGrid products={products} />
              <Pagination
                page={page}
                total={total}
                pageSize={pageSize}
                href={(p) => `/shop/${shop.username}${p > 1 ? `?page=${p}` : ''}`}
              />
            </>
          ) : (
            <EmptyState title="No pieces listed yet" description="Check back soon — new work is on the way." />
          )}
        </div>
      </div>
    </>
  )
}
