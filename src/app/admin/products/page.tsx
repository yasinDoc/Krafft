import Image from 'next/image'
import Link from 'next/link'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { Pagination } from '@/components/ui/pagination'
import { formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { ProductModerationButtons } from './moderation-buttons'

export const metadata = { title: 'Products' }
const PAGE = 30

export default async function AdminProductsPage({ searchParams }: PageProps<'/admin/products'>) {
  const sp = await searchParams
  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : ''

  const supabase = await createClient()
  let query = supabase
    .from('products')
    .select('id, title, price, stock, status, images, created_at, creator:creator_profiles!inner(shop_name, username)', { count: 'exact' })
    .neq('status', 'archived')
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1)
  if (q) query = query.textSearch('search', q, { type: 'websearch', config: 'simple' })
  const { data: products, count, error } = await query
  if (error) throw error

  return (
    <>
      <PageHeader title="Products" description="Pause or remove listings that break the seller agreement." />
      <form className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search titles…" aria-label="Search products" className="field-input h-9 max-w-xs" />
        <button className="h-9 rounded-full border border-line bg-white px-4 text-sm">Search</button>
      </form>
      {!products?.length ? (
        <EmptyState title="No products" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <tbody className="divide-y divide-line">
              {products.map((p) => {
                const creator = p.creator as unknown as { shop_name: string; username: string }
                return (
                  <tr key={p.id}>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-paper">
                          {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}
                        </div>
                        <div>
                          <Link href={`/products/${p.id}`} className="font-medium hover:text-accent">
                            {p.title}
                          </Link>
                          <p className="text-muted">{creator.shop_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">{formatTk(p.price)}</td>
                    <td className="p-3">{p.stock} in stock</td>
                    <td className="p-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3 text-right">
                      <ProductModerationButtons productId={p.id} status={p.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} total={count ?? 0} pageSize={PAGE} href={(n) => `/admin/products?${q ? `q=${encodeURIComponent(q)}&` : ''}page=${n}`} />
    </>
  )
}
