import Image from 'next/image'
import Link from 'next/link'
import { ImageOff } from 'lucide-react'
import { formatTk } from '@/lib/format'
import { getT } from '@/lib/i18n/server'
import type { ProductCardData } from '@/lib/queries/catalog'

type CardLabels = { by: string; soldOut: string }
const DEFAULT_LABELS: CardLabels = { by: 'by', soldOut: 'Sold out' }

export function ProductCard({
  product,
  priority = false,
  labels = DEFAULT_LABELS,
}: {
  product: ProductCardData
  priority?: boolean
  labels?: CardLabels
}) {
  const soldOut = product.status === 'sold_out' || product.stock === 0
  const image = product.images[0]
  return (
    <article className="group relative">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper">
        {image ? (
          <Image
            src={image}
            alt={product.image_alts?.[0] || product.title}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted">
            <ImageOff className="size-8" aria-hidden />
          </div>
        )}
        {soldOut && (
          <span className="absolute top-3 left-3 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-medium text-cream">
            {labels.soldOut}
          </span>
        )}
      </div>
      <div className="mt-3 space-y-0.5">
        <h3 className="line-clamp-1 font-sans text-[15px] font-medium text-ink">
          <Link href={`/products/${product.id}`} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {labels.by}{' '}
          <Link href={`/shop/${product.creator.username}`} className="relative z-10 hover:text-accent">
            {product.creator.shop_name}
          </Link>
        </p>
        <p className="pt-1 font-medium text-ink">{formatTk(product.price)}</p>
      </div>
    </article>
  )
}

export async function ProductGrid({ products }: { products: ProductCardData[] }) {
  const t = await getT()
  const labels = { by: t('card.by'), soldOut: t('card.soldOut') }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} labels={labels} />
      ))}
    </div>
  )
}
