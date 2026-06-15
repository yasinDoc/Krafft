import Link from 'next/link'
import Image from 'next/image'
import { Star, ShoppingCart } from 'lucide-react'

interface ProductCardProps {
  id: string
  title: string
  price: number
  image?: string
  creator: string
  rating: number
  category: string
}

export function ProductCard({ id, title, price, image, creator, rating, category }: ProductCardProps) {
  return (
    <Link href={`/products/${id}`}>
      <div className="group cursor-pointer overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-lg">
        {/* Image */}
        <div className="relative aspect-square w-full overflow-hidden bg-stone-100">
          {image ? (
            <Image
              src={image}
              alt={title}
              fill
              className="object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="text-sm text-stone">No image</span>
            </div>
          )}
          {/* Category Badge */}
          <div className="absolute top-2 right-2">
            <span className="inline-block rounded-full bg-terracotta/90 px-3 py-1 text-xs font-medium uppercase tracking-wider text-white">
              {category}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Title */}
          <h3 className="line-clamp-2 font-medium text-ink group-hover:text-terracotta">{title}</h3>

          {/* Creator */}
          <p className="mt-1 text-sm text-stone">{creator}</p>

          {/* Rating */}
          <div className="mt-2 flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={14}
                className={`transition-colors ${i < Math.floor(rating) ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
              />
            ))}
            <span className="ml-1 text-xs text-stone">({rating})</span>
          </div>

          {/* Price & Button */}
          <div className="mt-3 flex items-center justify-between">
            <p className="text-lg font-semibold text-ink">
              Tk {new Intl.NumberFormat('en-BD').format(price)}
            </p>
            <button
              onClick={(e) => {
                e.preventDefault()
                // TODO: Add to cart
              }}
              className="rounded-lg bg-terracotta/10 p-2 text-terracotta transition-colors hover:bg-terracotta/20"
            >
              <ShoppingCart size={18} />
            </button>
          </div>
        </div>
      </div>
    </Link>
  )
}
