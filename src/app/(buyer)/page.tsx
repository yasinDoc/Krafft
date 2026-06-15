'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import { ProductCard } from '../../../components/products/ProductCard'
import { Input } from '../../../components/ui/input'
import { Button } from '../../../components/ui/button'

type Product = {
  id: string
  title: string
  description: string
  price: number
  category: string
  images: string[]
  creator_id: string
  stock: number
  status: string
  views: number
  created_at: string
}

type Creator = {
  id: string
  shop_name: string
  username: string
}

const categories = ['All', 'Fashion', 'Beauty', 'Handcraft']

export default function BuyerHomepage() {
  const [products, setProducts] = useState<Product[]>([])
  const [creators, setCreators] = useState<Map<string, Creator>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    const loadProducts = async () => {
      try {
        // Load active products
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('*')
          .eq('status', 'active')
          .order('created_at', { ascending: false })

        if (productsError) throw productsError

        setProducts(productsData || [])

        // Load creator info for all products
        const creatorIds = Array.from(new Set((productsData || []).map((p) => p.creator_id)))
        if (creatorIds.length > 0) {
          const { data: creatorsData, error: creatorsError } = await supabase
            .from('creator_profiles')
            .select('id, shop_name, username')
            .in('id', creatorIds)

          if (creatorsError) throw creatorsError

          const creatorsMap = new Map(creatorsData?.map((c) => [c.id, c]) || [])
          setCreators(creatorsMap)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load products')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === 'All' || product.category?.toLowerCase() === selectedCategory.toLowerCase()
    const matchesSearch = product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-terracotta via-orange-400 to-orange-500 px-4 py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-4xl font-display font-bold text-white sm:text-5xl lg:text-6xl">
            Discover Handcrafted Excellence
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Explore unique fashion, beauty, and handcraft creations from independent makers in Bangladesh and beyond.
          </p>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="border-b border-stone-200 bg-stone-50 px-4 py-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Search Bar */}
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                onClick={() => setSelectedCategory(category)}
                variant={selectedCategory === category ? 'primary' : 'outline'}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-terracotta text-white'
                    : 'border-stone-300 text-stone-700 hover:border-stone-400'
                }`}
              >
                {category}
              </Button>
            ))}
          </div>

          {/* Results count */}
          <p className="text-sm text-stone">
            Showing {filteredProducts.length} of {products.length} products
          </p>
        </div>
      </section>

      {/* Products Grid */}
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-terracotta"></div>
                <p className="mt-4 text-stone">Loading products...</p>
              </div>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-center text-destructive">
              {error}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 py-16 text-center">
              <p className="text-lg font-medium text-stone">No products found</p>
              <p className="mt-2 text-sm text-stone">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const creator = creators.get(product.creator_id)
                return (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    price={product.price}
                    image={product.images?.[0]}
                    creator={creator?.shop_name || 'Unknown Creator'}
                    rating={4.5}
                    category={product.category || 'Uncategorized'}
                  />
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
