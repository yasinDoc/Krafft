// src/components/products/ProductCard.tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

interface ProductCardProps {
  id: string
  title: string
  price: number
  images: string[]
  imageFallback?: React.ReactNode  // ✅ added
  category: 'fashion' | 'beauty' | 'handcraft'
  creator: {
    username: string
    shop_name: string
  }
  status?: 'active' | 'draft' | 'paused' | 'sold_out'
  rating?: number
  reviewCount?: number
  discount?: number
  prime?: boolean
}

export default function ProductCard({
  id,
  title,
  price,
  images,
  imageFallback,  // ✅ added
  category,
  creator,
  status = 'active',
  rating = 4.5,
  reviewCount = 128,
  discount = 0,
  prime = false
}: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false)
  const isSoldOut = status === 'sold_out'
  const originalPrice = discount > 0 ? Math.round(price / (1 - discount / 100)) : price

  const renderStars = (rating: number) => {
    return [1, 2, 3, 4, 5].map((i) => (
      <svg key={i} className={`w-3 h-3 ${i <= Math.floor(rating) ? 'text-gold' : 'text-stone/30'}`} fill="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))
  }

  return (
    <div className="bg-sand rounded-lg border border-stone/10 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col group">

      {/* Image Container */}
      <Link href={`/products/${id}`} className="relative aspect-square overflow-hidden bg-stone/5">

        {/* ✅ Show image, fallback div, or default gray box */}
        {images.length > 0 ? (
          <Image
            src={images[0]}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          />
        ) : imageFallback ? (
          <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
            {imageFallback}
          </div>
        ) : (
          <div className="w-full h-full bg-sand flex items-center justify-center text-stone text-sm">
            No Image
          </div>
        )}

        {/* Discount Badge */}
        {discount > 0 && !isSoldOut && (
          <div className="absolute top-3 left-3 bg-terracotta text-parchment px-2 py-1 rounded text-xs font-semibold">
            -{discount}%
          </div>
        )}

        {/* Prime Badge */}
        {prime && !isSoldOut && (
          <div className="absolute top-3 right-3 bg-gold text-ink px-2 py-1 rounded text-xs font-semibold">
            ⭐ Featured
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            setIsWishlisted(!isWishlisted)
          }}
          className="absolute bottom-3 right-3 bg-parchment rounded-full p-2 shadow-sm hover:shadow-md transition-all opacity-0 group-hover:opacity-100 border border-stone/20"
        >
          <svg
            className={`w-4 h-4 ${isWishlisted ? 'fill-terracotta text-terracotta' : 'text-stone'}`}
            fill={isWishlisted ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>

        {/* Sold Out Overlay */}
        {isSoldOut && (
          <div className="absolute inset-0 bg-ink/60 flex items-center justify-center">
            <span className="text-parchment font-semibold text-sm bg-ink px-3 py-2 rounded">Sold Out</span>
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="p-4 flex flex-col flex-grow">

        {/* Creator Info */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 bg-stone/20 rounded-full flex items-center justify-center text-xs font-semibold text-ink">
            {creator.shop_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <Link href={`/shop/${creator.username}`} className="text-xs text-stone hover:text-terracotta transition-colors font-medium">
              {creator.shop_name}
            </Link>
            <div className="flex items-center gap-1">
              <span className="text-sage text-xs">✓</span>
              <span className="text-xs text-stone">Verified</span>
            </div>
          </div>
        </div>

        {/* Title */}
        <Link href={`/products/${id}`}>
          <h3 className="font-display text-sm font-semibold text-ink line-clamp-2 group-hover:text-terracotta transition-colors mb-2 leading-tight">
            {title}
          </h3>
        </Link>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex gap-0.5">{renderStars(rating)}</div>
          <span className="text-xs text-stone font-medium">{rating} ({reviewCount})</span>
        </div>

        {/* Price + Button */}
        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="font-display text-lg font-semibold text-terracotta">
              Tk {price.toLocaleString()}
            </span>
            {originalPrice !== price && (
              <span className="text-sm text-stone line-through">
                Tk {originalPrice.toLocaleString()}
              </span>
            )}
          </div>
          <button
            disabled={isSoldOut}
            className="w-full bg-terracotta hover:bg-umber text-parchment font-semibold py-2.5 px-4 rounded-md transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSoldOut ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>

      </div>
    </div>
  )
}