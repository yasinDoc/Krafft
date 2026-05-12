// src/app/(buyer)/page.tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import ProductCard from '@/components/products/ProductCard'

// Mock data - replace with real data from API
const mockProducts = [
  {
    id: '1',
    title: 'Premium Leather Handbag with Traditional Design',
    price: 2500,
    images: ['https://via.placeholder.com/300x300?text=Handbag'],
    category: 'fashion' as const,
    creator: { username: 'artisan1', shop_name: 'Dhaka Artisans' },
    rating: 4.5,
    reviewCount: 128,
    discount: 15,
    prime: true
  },
  {
    id: '2',
    title: 'Handmade Organic Skincare Set',
    price: 1800,
    images: ['https://via.placeholder.com/300x300?text=Skincare'],
    category: 'beauty' as const,
    creator: { username: 'beauty_shop', shop_name: 'Natural Beauty Co' },
    rating: 4.8,
    reviewCount: 256,
    discount: 10,
    prime: true
  },
  {
    id: '3',
    title: 'Traditional Terracotta Pottery Bowl',
    price: 950,
    images: ['https://via.placeholder.com/300x300?text=Pottery'],
    category: 'handcraft' as const,
    creator: { username: 'potter_craft', shop_name: 'Village Crafts' },
    rating: 4.3,
    reviewCount: 89,
    discount: 0,
    prime: false
  },
  {
    id: '4',
    title: 'Embroidered Cotton Saree Collection',
    price: 3200,
    images: ['https://via.placeholder.com/300x300?text=Saree'],
    category: 'fashion' as const,
    creator: { username: 'weaver_hub', shop_name: 'Heritage Weavers' },
    rating: 4.7,
    reviewCount: 342,
    discount: 20,
    prime: true
  },
  {
    id: '5',
    title: 'Natural Herbal Bath Salts',
    price: 680,
    images: ['https://via.placeholder.com/300x300?text=Bath+Salts'],
    category: 'beauty' as const,
    creator: { username: 'herb_naturals', shop_name: 'Herbal Naturals' },
    rating: 4.6,
    reviewCount: 175,
    discount: 5,
    prime: true
  },
  {
    id: '6',
    title: 'Hand-woven Jute Basket Set',
    price: 1200,
    images: ['https://via.placeholder.com/300x300?text=Basket'],
    category: 'handcraft' as const,
    creator: { username: 'jute_master', shop_name: 'Jute Masters' },
    rating: 4.4,
    reviewCount: 112,
    discount: 8,
    prime: false
  },
  {
    id: '7',
    title: 'Silk Embroidered Kurta for Men',
    price: 1500,
    images: ['https://via.placeholder.com/300x300?text=Kurta'],
    category: 'fashion' as const,
    creator: { username: 'tailor_artisan', shop_name: 'Master Tailors' },
    rating: 4.6,
    reviewCount: 204,
    discount: 12,
    prime: true
  },
  {
    id: '8',
    title: 'Organic Face Serum with Rose Oil',
    price: 890,
    images: ['https://via.placeholder.com/300x300?text=Serum'],
    category: 'beauty' as const,
    creator: { username: 'organic_lab', shop_name: 'Organic Beauty Lab' },
    rating: 4.9,
    reviewCount: 512,
    discount: 18,
    prime: true
  }
]

export default function BuyerHomepage() {
  return (
    <div className="min-h-screen bg-parchment">
      {/* Hero Section */}
      <section className="bg-ink text-parchment">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="font-mono text-sm text-stone/60 mb-6 tracking-wider">// MADE BY REAL PEOPLE</div>
              <h1 className="font-display text-5xl lg:text-6xl font-semibold leading-tight mb-6">
                Made by real people.<br />
                <em className="text-terracotta">For real moments.</em>
              </h1>
              <p className="text-stone/80 text-lg leading-relaxed mb-8 max-w-md">
                Discover handcrafted fashion, beauty & artisan goods from independent creators across Bangladesh.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="#featured"
                  className="bg-terracotta hover:bg-umber text-parchment font-semibold py-4 px-8 rounded-lg transition-colors text-center"
                >
                  Shop Now
                </Link>
                <Link
                  href="/login"
                  className="border border-stone/30 text-stone/80 hover:text-parchment hover:border-stone/50 font-semibold py-4 px-8 rounded-lg transition-colors text-center"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="bg-sand text-ink hover:bg-parchment font-semibold py-4 px-8 rounded-lg transition-colors text-center"
                >
                  Create account
                </Link>
                <Link
                  href="/creator/onboarding"
                  className="border border-stone/30 text-stone/80 hover:text-parchment hover:border-stone/50 font-semibold py-4 px-8 rounded-lg transition-colors text-center"
                >
                  Sell on Krafft
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="bg-stone/10 rounded-2xl p-8 border border-stone/20">
                <div className="text-center">
                  <div className="text-6xl mb-4">🧵</div>
                  <p className="text-stone/60 text-sm">Handcrafted with care</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Pills */}
      <section className="bg-sand border-y border-stone/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            <Link
              href="/category/all"
              className="bg-ink text-parchment px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-stone transition-colors"
            >
              All
            </Link>
            <Link
              href="/category/fashion"
              className="bg-terracotta/10 text-terracotta px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-terracotta/20 transition-colors"
            >
              Fashion
            </Link>
            <Link
              href="/category/beauty"
              className="bg-sage/10 text-sage px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-sage/20 transition-colors"
            >
              Beauty
            </Link>
            <Link
              href="/category/handcraft"
              className="bg-umber/10 text-umber px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-umber/20 transition-colors"
            >
              Handcraft
            </Link>
            <Link
              href="/category/jewelry"
              className="bg-gold/10 text-gold px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-gold/20 transition-colors"
            >
              Jewelry
            </Link>
            <Link
              href="/category/home"
              className="bg-blush/10 text-blush px-6 py-3 rounded-full font-semibold text-sm whitespace-nowrap hover:bg-blush/20 transition-colors"
            >
              Home Decor
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Featured Products */}
        <section id="featured" className="mb-20">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="font-display text-4xl font-semibold text-ink mb-2">Featured Products</h2>
              <p className="text-stone text-lg">Handpicked by our curators</p>
            </div>
            <Link
              href="/products"
              className="text-terracotta hover:text-umber font-semibold transition-colors"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mockProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </section>

        {/* Trust Section */}
        <section className="bg-sand rounded-2xl p-12 border border-stone/10">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-semibold text-ink mb-4">Why shop on Krafft?</h2>
            <p className="text-stone text-lg max-w-2xl mx-auto">Every purchase supports local artisans and guarantees authentic, handcrafted quality.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-sage/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">✓</span>
              </div>
              <h3 className="font-display font-semibold text-ink mb-2">Verified Creators</h3>
              <p className="text-stone text-sm">Every artisan is personally vetted for quality and authenticity.</p>
            </div>
            <div className="text-center">
              <div className="bg-terracotta/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔒</span>
              </div>
              <h3 className="font-display font-semibold text-ink mb-2">Secure Payments</h3>
              <p className="text-stone text-sm">SSL-encrypted checkout with bKash and card payment options.</p>
            </div>
            <div className="text-center">
              <div className="bg-gold/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">↩️</span>
              </div>
              <h3 className="font-display font-semibold text-ink mb-2">7-Day Returns</h3>
              <p className="text-stone text-sm">Not satisfied? Return within 7 days for a full refund.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}