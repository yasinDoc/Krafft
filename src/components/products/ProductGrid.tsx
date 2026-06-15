import { ProductCard } from './ProductCard'

interface Product {
  id: string
  title: string
  price: number
  images?: string[]
  creator?: string
  rating?: number
  category?: string
}

interface ProductGridProps {
  products: Product[]
  loading?: boolean
  error?: string | null
  emptyMessage?: string
}

export function ProductGrid({ products, loading = false, error = null, emptyMessage = 'No products found' }: ProductGridProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-terracotta"></div>
          <p className="mt-4 text-stone">Loading products...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-center text-destructive">
        {error}
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 py-16 text-center">
        <p className="text-lg font-medium text-stone">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          title={product.title}
          price={product.price}
          image={product.images?.[0]}
          creator={product.creator || 'Unknown Creator'}
          rating={product.rating || 0}
          category={product.category || 'Uncategorized'}
        />
      ))}
    </div>
  )
}
