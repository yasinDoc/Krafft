import type { Metadata } from 'next'
import Link from 'next/link'
import { SearchX } from 'lucide-react'
import { ProductGrid } from '@/components/products/product-card'
import { EmptyState } from '@/components/ui/misc'
import { Pagination } from '@/components/ui/pagination'
import { cn } from '@/components/ui/utils'
import { listProducts, type ProductSort } from '@/lib/queries/catalog'
import { CATEGORIES, categoryLabel, type CategorySlug } from '@/lib/site'

type Search = { category?: string; q?: string; sort?: string; page?: string }

function parse(params: Search) {
  const category = CATEGORIES.some((c) => c.slug === params.category) ? (params.category as CategorySlug) : undefined
  const sort: ProductSort =
    params.sort === 'price_asc' || params.sort === 'price_desc' ? params.sort : 'newest'
  const q = params.q?.trim().slice(0, 100) || undefined
  const page = Math.max(1, Math.min(500, Number.parseInt(params.page ?? '1', 10) || 1))
  return { category, sort, q, page }
}

export async function generateMetadata({ searchParams }: PageProps<'/products'>): Promise<Metadata> {
  const { category, q } = parse((await searchParams) as Search)
  const title = q ? `Search: ${q}` : category ? `Handmade ${categoryLabel(category).toLowerCase()}` : 'Shop all'
  return {
    title,
    alternates: { canonical: category ? `/products?category=${category}` : '/products' },
    robots: q ? { index: false } : undefined,
  }
}

export default async function ProductsPage({ searchParams }: PageProps<'/products'>) {
  const { category, sort, q, page } = parse((await searchParams) as Search)
  const { products, total, pageSize } = await listProducts({ category, sort, q, page })

  const href = (overrides: Partial<{ category?: string; sort?: string; page?: number }>) => {
    const p = new URLSearchParams()
    const next = { category, sort: sort === 'newest' ? undefined : sort, q, page: undefined, ...overrides }
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== '' && v !== 1) p.set(k, String(v))
    const s = p.toString()
    return s ? `/products?${s}` : '/products'
  }

  const heading = q ? `Results for “${q}”` : category ? categoryLabel(category) : 'Shop all'

  return (
    <div className="container-page py-10">
      <div className="mb-8">
        <p className="eyebrow mb-2">{total} {total === 1 ? 'piece' : 'pieces'}</p>
        <h1 className="text-4xl font-semibold">{heading}</h1>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
          {[{ slug: undefined, label: 'All' }, ...CATEGORIES].map((c) => {
            const active = c.slug === category
            return (
              <Link
                key={c.label}
                href={href({ category: c.slug })}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-sm transition',
                  active ? 'border-ink bg-ink text-cream' : 'border-line bg-white hover:border-ink/30',
                )}
              >
                {c.label}
              </Link>
            )
          })}
        </nav>
        <form className="flex items-center gap-2 text-sm" action="/products">
          {category && <input type="hidden" name="category" value={category} />}
          {q && <input type="hidden" name="q" value={q} />}
          <label htmlFor="sort" className="text-muted">
            Sort
          </label>
          <select id="sort" name="sort" defaultValue={sort} className="h-9 rounded-full border border-line bg-white px-3">
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
          <button className="h-9 rounded-full border border-line bg-white px-3 hover:bg-paper">Apply</button>
        </form>
      </div>

      {products.length > 0 ? (
        <>
          <ProductGrid products={products} />
          <Pagination page={page} total={total} pageSize={pageSize} href={(p) => href({ page: p })} />
        </>
      ) : (
        <EmptyState
          icon={<SearchX className="size-6" />}
          title="Nothing here yet"
          description={q ? 'Try a different search, or browse all categories.' : 'New pieces are added every week.'}
          action={{ href: '/products', label: 'Browse everything' }}
        />
      )}
    </div>
  )
}
