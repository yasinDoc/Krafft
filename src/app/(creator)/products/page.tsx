"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, PencilLine, Plus } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { loadCreatorProducts, type CreatorProductSummary } from '../../../lib/creator-dashboard'

type ProductsViewState = {
  loading: boolean
  error: string | null
  shopName: string
  products: CreatorProductSummary[]
  totalProducts: number
  draftCount: number
  soldOutCount: number
}

export default function CreatorProductsPage() {
  const [state, setState] = useState<ProductsViewState>({
    loading: true,
    error: null,
    shopName: 'Your shop',
    products: [],
    totalProducts: 0,
    draftCount: 0,
    soldOutCount: 0,
  })

  useEffect(() => {
    let active = true

    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) {
        return
      }

      if (!user) {
        setState((current) => ({ ...current, loading: false, error: 'Sign in to manage your products.' }))
        return
      }

      try {
        const result = await loadCreatorProducts(user.id)

        if (!active) {
          return
        }

        setState({
          loading: false,
          error: null,
          shopName: 'Your shop',
          products: result.products,
          totalProducts: result.totalProducts,
          draftCount: result.draftCount,
          soldOutCount: result.soldOutCount,
        })
      } catch (err) {
        if (!active) {
          return
        }

        setState((current) => ({
          ...current,
          loading: false,
          error: err instanceof Error ? err.message : 'Could not load products.',
        }))
      }
    }

    void loadData()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Product listing</p>
            <h1 className="text-3xl font-display font-semibold text-ink">Manage your catalog</h1>
            <p className="max-w-2xl text-sm leading-6 text-stone">
              Keep drafts, active listings, and sold-out items in one place while the CRUD layer is being wired up.
            </p>
          </div>

          <Link
            href="/creator/products/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream transition hover:bg-umber"
          >
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </div>

        {state.loading ? (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-sm text-stone">
            Loading your products…
          </div>
        ) : state.error ? (
          <div className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {state.error}
          </div>
        ) : state.products.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-sm text-stone">
            No products yet. Create your first listing to get started.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {state.products.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-3xl border border-stone-200 bg-stone-50/70 p-5">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.title} className="mb-4 h-40 w-full rounded-2xl object-cover" />
                ) : null}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-stone">{product.category}</p>
                    <h2 className="mt-2 text-xl font-semibold text-ink">{product.title}</h2>
                    <p className="mt-2 text-sm text-stone">Price: {product.priceLabel}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-terracotta">
                    {product.status}
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-200 pt-4 text-sm text-stone">
                  <span>{product.stock} in stock</span>
                  <Link href={`/creator/products/${product.id}/edit`} className="inline-flex items-center gap-2 text-terracotta transition hover:text-umber">
                    <PencilLine className="h-4 w-4" />
                    Edit
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 text-sm text-stone">
          <span className="rounded-full bg-stone-100 px-3 py-2">{state.totalProducts} products total</span>
          <span className="rounded-full bg-stone-100 px-3 py-2">{state.draftCount} draft</span>
          <span className="rounded-full bg-stone-100 px-3 py-2">{state.soldOutCount} sold out</span>
        </div>
      </section>
    </div>
  )
}
