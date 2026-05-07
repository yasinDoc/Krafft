// src/components/products/ProductCard.tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Badge } from '@/components/ui'
import { useState } from 'react'

interface ProductCardProps {
  id: string
  title: string
  price: number
  images: string[]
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

const categoryLabels = {
  fashion: 'Fashion',
  beauty: 'Beauty',
  handcraft: 'Handcraft'
}

const categoryColors = {
  fashion: 'bg-blue-100 text-blue-800',
  beauty: 'bg-pink-100 text-pink-800',
  handcraft: 'bg-yellow-100 text-yellow-800'
}

export default function ProductCard({
  id,
  title,
  price,
  images,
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
  const discountPercent = discount

  const renderStars = (rating: number) => {
    const stars = []
    const fullStars = Math.floor(rating)
    const hasHalfStar = rating % 1 !== 0

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <svg key={i} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        )
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <svg key={i} className="w-4 h-4 text-yellow-200" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        )
      } else {
        stars.push(
          <svg key={i} className="w-4 h-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        )
      }
    }
    return stars
  }

  return (
    <div
      className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col group ${
        isSoldOut ? 'opacity-60' : ''
      }`}
    >
      {/* Image Container */}
      <Link href={`/products/${id}`} className="relative aspect-square overflow-hidden bg-gray-100">
        <Image
          src={images[0] || '/placeholder-product.jpg'}
          alt={title}
          fill
          className="object-cover group-hover:scale-110 transition-transform duration-300"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        
        {/* Discount Badge */}
        {discountPercent > 0 && !isSoldOut && (
          <div className="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 rounded text-sm font-bold">
            -{discountPercent}%
          </div>
        )}

        {/* Prime Badge */}
        {prime && !isSoldOut && (
          <div className="absolute top-2 left-2 bg-blue-600 text-white px-2 py-1 rounded text-xs font-bold">
            Prime
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            setIsWishlisted(!isWishlisted)
          }}
          className="absolute bottom-2 right-2 bg-white rounded-full p-2 shadow-md hover:shadow-lg transition-shadow opacity-0 group-hover:opacity-100"
        >
          <svg
            className={`w-5 h-5 ${isWishlisted ? 'fill-red-600 text-red-600' : 'text-gray-600'}`}
            fill={isWishlisted ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>

        {isSoldOut && (
          <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
            <span className="text-white font-semibold text-lg bg-black bg-opacity-60 px-3 py-1 rounded">Sold Out</span>
          </div>
        )}
      </Link>

      {/* Content Container */}
      <div className="p-3 flex flex-col flex-grow">
        {/* Category Badge */}
        <div className="mb-2">
          <Badge variant="secondary" className={categoryColors[category]}>
            {categoryLabels[category]}
          </Badge>
        </div>

        {/* Title */}
        <Link href={`/products/${id}`}>
          <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-teal-600 transition-colors mb-2 h-10">
            {title}
          </h3>
        </Link>

        {/* Creator Info */}
        <p className="text-xs text-gray-600 mb-2 hover:text-teal-600 cursor-pointer">
          <Link href={`/shop/${creator.username}`}>by {creator.shop_name}</Link>
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-2">
          <div className="flex gap-0.5">
            {renderStars(rating)}
          </div>
          <span className="text-xs text-gray-600">({reviewCount})</span>
        </div>

        {/* Price Container */}
        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-lg font-bold text-teal-600">
              Tk {price.toLocaleString()}
            </span>
            {originalPrice !== price && (
              <span className="text-sm text-gray-500 line-through">
                Tk {originalPrice.toLocaleString()}
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button className="w-full bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white py-2 rounded font-semibold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSoldOut}>
            {isSoldOut ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  )
}