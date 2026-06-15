// src/app/shop/[username]/page.tsx
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { getCreatorByUsername, getCreatorProducts } from '@/lib/supabase'
import ProductCard from '@/components/products/ProductCard'
import { Badge } from '@/components/ui/badge'
import { MapPin, Calendar, Package } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface CreatorShopPageProps {
  params: Promise<{
    username: string
  }>
}

export async function generateMetadata({ params }: CreatorShopPageProps) {
  const { username } = await params

  // Check if Supabase is configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      title: 'Creator Shop - Krafft',
      description: 'Shop handmade products from local creators',
    }
  }

  try {
    const creator = (await getCreatorByUsername(username)) as any

    return {
      title: `${creator.shop_name} - Krafft`,
      description: creator.bio || `Shop handmade products from ${creator.shop_name}`,
      openGraph: {
        title: `${creator.shop_name} - Krafft`,
        description: creator.bio || `Shop handmade products from ${creator.shop_name}`,
        images: creator.banner_url ? [creator.banner_url] : [],
      },
    }
  } catch (error) {
    return {
      title: 'Creator Shop - Krafft',
      description: 'Shop handmade products from local creators',
    }
  }
}

export default async function CreatorShopPage({ params }: CreatorShopPageProps) {
  const { username } = await params

  // Check if Supabase is configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Database not configured</h2>
          <p className="text-gray-600">
            Please configure your Supabase credentials to view creator shops.
          </p>
        </div>
      </div>
    )
  }

  try {
    const creator = (await getCreatorByUsername(username)) as any
    const products = (await getCreatorProducts(creator.id)) as any[]

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Banner */}
        <div className="relative h-64 md:h-80 bg-gradient-to-r from-teal-600 to-teal-700">
          {creator.banner_url && (
            <Image
              src={creator.banner_url}
              alt={`${creator.shop_name} banner`}
              fill
              className="object-cover"
              priority
            />
          )}
          <div className="absolute inset-0 bg-black bg-opacity-20" />
        </div>

        {/* Creator Info */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <div className="flex flex-col md:flex-row md:items-end md:space-x-6">
              {/* Avatar */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gray-200 border-4 border-white overflow-hidden">
                  {creator.avatar_url ? (
                    <Image
                      src={creator.avatar_url}
                      alt={creator.shop_name}
                      width={128}
                      height={128}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-teal-100 flex items-center justify-center">
                      <span className="text-2xl md:text-3xl font-bold text-teal-600">
                        {creator.shop_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Creator Details */}
              <div className="flex-1 mt-4 md:mt-0">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                  {creator.shop_name}
                </h1>

                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                  <div className="flex items-center">
                    <span className="text-gray-500 mr-1">@{creator.username}</span>
                  </div>

                  {creator.location && (
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      {creator.location}
                    </div>
                  )}

                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    Joined {new Date(creator.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long'
                    })}
                  </div>

                  <div className="flex items-center">
                    <Package className="w-4 h-4 mr-1" />
                    {products.length} product{products.length !== 1 ? 's' : ''}
                  </div>
                </div>

                {creator.bio && (
                  <p className="text-gray-700 leading-relaxed max-w-2xl">
                    {creator.bio}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl md:text-2xl font-semibold text-gray-900">
                Products by {creator.shop_name}
              </h2>
              <Link
                href="/"
                className="text-teal-600 hover:text-teal-700 text-sm font-medium"
              >
                ← Back to all products
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No products yet</h3>
                <p className="text-gray-600">
                  {creator.shop_name} hasn't added any products yet. Check back later!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    price={product.price}
                    images={product.images}
                    category={product.category}
                    creator={{
                      username: creator.username,
                      shop_name: creator.shop_name
                    }}
                    status={product.status}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  } catch (error) {
    console.error('Error loading creator shop:', error)
    notFound()
  }
}