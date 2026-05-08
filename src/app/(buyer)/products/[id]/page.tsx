// src/app/(buyer)/products/[id]/page.tsx
'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { getProduct } from '@/lib/supabase'
import { useCart } from '@/context/CartContext'
import { Button, Badge } from '@/components/ui'
import { Skeleton } from '@/components/ui'
import { ShoppingCart, ArrowLeft, MapPin, Star } from 'lucide-react'

interface ProductDetailPageProps {
  params: {
    id: string
  }
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()

  useEffect(() => {
    // Temporary: Use mock data instead of database
    const mockProduct = {
      id: params.id,
      title: 'Premium Leather Handbag with Traditional Design',
      price: 2500,
      images: ['https://via.placeholder.com/600x600?text=Handbag+1', 'https://via.placeholder.com/600x600?text=Handbag+2', 'https://via.placeholder.com/600x600?text=Handbag+3'],
      category: 'fashion',
      description: 'This exquisite leather handbag combines traditional craftsmanship with modern design. Handcrafted by skilled artisans using premium leather sourced from local tanneries. Features intricate embroidery and durable hardware.',
      creator: {
        username: 'artisan1',
        shop_name: 'Dhaka Artisans',
        bio: 'Traditional leather craftsmen with 20+ years of experience',
        location: 'Dhaka, Bangladesh'
      }
    }
    setProduct(mockProduct)
    setLoading(false)
  }, [params.id])

  const handleAddToCart = () => {
    if (product) {
      for (let i = 0; i < quantity; i++) {
        addItem({
          id: product.id,
          title: product.title,
          price: product.price,
          images: product.images,
          category: product.category,
          creator: product.creator
        })
      }
      setQuantity(1)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-parchment">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-24 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <Skeleton className="aspect-square rounded-lg" />
            <div className="space-y-6">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-parchment flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-display font-bold text-ink mb-2">Product not found</h2>
          <p className="text-stone mb-6">{error || 'This product could not be loaded.'}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-terracotta hover:text-umber transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Shopping
          </Link>
        </div>
      </div>
    )
  }

  const mainImage = product.images?.[selectedImageIndex] || '/placeholder.jpg'
  const rating = 4.5 // Placeholder - will be dynamic with reviews
  const reviews = 24 // Placeholder - will be dynamic with reviews

  return (
    <div className="min-h-screen bg-parchment">
      {/* Header */}
      <header className="bg-ink text-parchment border-b border-terracotta/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-parchment/70 hover:text-parchment transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Products
          </Link>
        </div>
      </header>

      {/* Product Details */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
          {/* Images */}
          <div className="space-y-4">
            <div className="bg-sand rounded-lg overflow-hidden aspect-square border border-stone/10">
              <Image
                src={mainImage}
                alt={product.title}
                width={600}
                height={600}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((image: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`aspect-square rounded-md overflow-hidden border-2 transition-colors ${
                      selectedImageIndex === index
                        ? 'border-terracotta'
                        : 'border-stone/20 hover:border-terracotta/40'
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${product.title} ${index + 1}`}
                      width={100}
                      height={100}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="bg-sand rounded-lg p-8 space-y-6">
            <div>
              <div className="flex items-start justify-between mb-4">
                <h1 className="text-4xl font-display font-bold text-ink flex-1 leading-tight">{product.title}</h1>
                <Badge className="bg-umber/10 text-umber ml-3 text-xs font-medium px-3 py-1">
                  {product.category?.charAt(0).toUpperCase() + product.category?.slice(1)}
                </Badge>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < Math.floor(rating)
                          ? 'fill-gold text-gold'
                          : 'text-stone/30'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-stone font-medium">
                  {rating} ({reviews} reviews)
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="pt-2 border-t border-stone/20">
              <p className="text-5xl font-display font-bold text-terracotta">Tk {product.price}</p>
              <p className="text-sm text-stone mt-2">Platform fee included (12%)</p>
            </div>

            {/* Description */}
            <div>
              <h3 className="font-display text-lg font-semibold text-ink mb-3">About this item</h3>
              <p className="text-stone leading-relaxed">
                {product.description || 'No description available for this product.'}
              </p>
            </div>

            {/* Creator Info - Trust Signal */}
            <div className="p-5 bg-parchment rounded-lg border border-sage/20">
              <h3 className="font-display font-semibold text-ink mb-3">Creator</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display font-semibold text-ink italic">{product.creator?.shop_name}</p>
                  <div className="flex items-center gap-2 text-sm text-stone mt-1">
                    <MapPin className="w-4 h-4" />
                    <span>Ships from Dhaka</span>
                  </div>
                </div>
                <Link
                  href={`/shop/${product.creator?.username}`}
                  className="text-terracotta hover:text-umber text-sm font-medium transition-colors"
                >
                  View Shop →
                </Link>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink mb-3">
                  Quantity
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="flex items-center justify-center w-11 h-11 rounded-lg border border-stone/30 hover:bg-parchment/50 transition-colors font-bold text-ink"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 px-3 py-2 text-center border border-stone/30 rounded-lg font-medium text-ink focus:outline-none focus:border-terracotta"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="flex items-center justify-center w-11 h-11 rounded-lg border border-stone/30 hover:bg-parchment/50 transition-colors font-bold text-ink"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full bg-terracotta hover:bg-umber text-parchment font-display font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-lg"
              >
                <ShoppingCart className="w-5 h-5" />
                Add to Cart
              </button>
            </div>

            {/* Trust Signals */}
            <div className="space-y-3 pt-4 border-t border-stone/20">
              <div className="flex items-start gap-3 text-sm">
                <span className="text-sage text-lg">✓</span>
                <p className="text-stone"><span className="font-medium text-ink">Verified Creator</span> · Trusted by {reviews} buyers</p>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <span className="text-sage text-lg">🔒</span>
                <p className="text-stone"><span className="font-medium text-ink">Secure checkout</span> · 7-day returns guaranteed</p>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <span className="text-sage text-lg">📦</span>
                <p className="text-stone"><span className="font-medium text-ink">Ships in 2-3 days</span> · Delivery in 5-7 days to Dhaka</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="bg-sand rounded-lg p-8 mb-12 border border-stone/10">
          <h2 className="text-3xl font-display font-bold text-ink mb-6">Customer Reviews</h2>
          <p className="text-stone">
            Reviews will appear here once customers purchase and share their experience with this handcrafted product.
          </p>
        </div>
      </main>
    </div>
  )
}