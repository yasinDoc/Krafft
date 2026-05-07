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
    <div className="min-h-screen bg-gray-50">
      {/* Hero Banner */}
      <div className="relative h-72 md:h-96 bg-gradient-to-r from-teal-500 to-blue-600 overflow-hidden">
        <div className="absolute inset-0 opacity-15">
          <Image
            src="https://via.placeholder.com/1920x400?text=Shop+Local"
            alt="Hero"
            fill
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white px-4">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Welcome to Krafft</h1>
            <p className="text-lg md:text-xl mb-8 opacity-95">Discover Unique Handmade Products from Local Artisans</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                href="#featured"
                className="bg-white text-teal-600 px-8 py-3 rounded-full font-semibold hover:bg-gray-100 transition-colors"
              >
                Shop Now
              </Link>
              <Link
                href="/category/all"
                className="bg-teal-700 text-white px-8 py-3 rounded-full font-semibold hover:bg-teal-800 transition-colors"
              >
                Browse All
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Category Cards */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Shop by Category</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Fashion */}
            <Link href="/category/fashion" className="group relative overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-shadow h-40">
              <div className="relative w-full h-full">
                <Image
                  src="https://via.placeholder.com/400x300?text=Fashion"
                  alt="Fashion"
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="absolute inset-0 bg-black bg-opacity-40 group-hover:bg-opacity-50 flex items-center justify-center transition-all">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-white mb-2">Fashion</h3>
                  <p className="text-white text-sm">Traditional & Modern Styles</p>
                </div>
              </div>
            </Link>

            {/* Beauty */}
            <Link href="/category/beauty" className="group relative overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-shadow h-40">
              <div className="relative w-full h-full">
                <Image
                  src="https://via.placeholder.com/400x300?text=Beauty"
                  alt="Beauty"
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="absolute inset-0 bg-black bg-opacity-40 group-hover:bg-opacity-50 flex items-center justify-center transition-all">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-white mb-2">Beauty</h3>
                  <p className="text-white text-sm">Natural & Organic Products</p>
                </div>
              </div>
            </Link>

            {/* Handcraft */}
            <Link href="/category/handcraft" className="group relative overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-shadow h-40">
              <div className="relative w-full h-full">
                <Image
                  src="https://via.placeholder.com/400x300?text=Handcraft"
                  alt="Handcraft"
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="absolute inset-0 bg-black bg-opacity-40 group-hover:bg-opacity-50 flex items-center justify-center transition-all">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-white mb-2">Handcraft</h3>
                  <p className="text-white text-sm">Artisan Made Items</p>
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* Deals of the Day */}
        <section className="mb-16 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Today's Deals</h2>
              <p className="text-sm text-gray-600 mt-1">Limited time offers on selected items</p>
            </div>
            <Link href="/deals" className="text-teal-600 font-semibold hover:text-teal-700 text-sm">
              See all deals →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {mockProducts.filter(p => p.discount > 0).slice(0, 4).map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section id="featured">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Featured Products</h2>
            <Link href="/all-products" className="text-teal-600 font-semibold hover:text-teal-700 text-sm">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {mockProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </section>

        {/* Info Section */}
        <section className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Free Shipping */}
          <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center hover:shadow-md transition-shadow">
            <div className="flex justify-center mb-4">
              <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Free Shipping</h3>
            <p className="text-gray-600 text-sm">On orders above Tk 500</p>
          </div>

          {/* Secure Payment */}
          <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center hover:shadow-md transition-shadow">
            <div className="flex justify-center mb-4">
              <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Secure Payment</h3>
            <p className="text-gray-600 text-sm">100% safe transactions</p>
          </div>

          {/* Easy Returns */}
          <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center hover:shadow-md transition-shadow">
            <div className="flex justify-center mb-4">
              <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 11l3 3L22 4m0 0l-9 9m9-9h-9" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Easy Returns</h3>
            <p className="text-gray-600 text-sm">7-day return policy</p>
          </div>
        </section>
      </div>
    </div>
  )
}