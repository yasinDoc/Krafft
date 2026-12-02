import Image from 'next/image'
import Link from 'next/link'
import { Package, Plus } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { formatTk } from '@/lib/format'
import { categoryLabel } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { ArchiveButton } from './archive-button'

export const metadata = { title: 'Products' }

export default async function CreatorProductsPage({ searchParams }: PageProps<'/creator/products'>) {
  const viewer = await requireCreator()
  const { saved } = await searchParams
  const supabase = await createClient()
  const { data: products, error } = await supabase
    .from('products')
    .select('id, title, price, stock, status, category, images, updated_at')
    .eq('creator_id', viewer.id)
    .order('status', { ascending: true })
    .order('updated_at', { ascending: false })
  if (error) throw error

  const visible = (products ?? []).filter((p) => p.status !== 'archived')
  const archived = (products ?? []).filter((p) => p.status === 'archived')

  return (
    <>
      <PageHeader
        title="Products"
        actions={
          <Link
            href="/creator/products/new"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-medium text-white hover:bg-accent-dark"
          >
            <Plus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />
      {saved && (
        <p role="status" className="mb-6 rounded-xl bg-sage-soft px-4 py-3 text-sm text-sage">
          Product saved.
        </p>
      )}
      {visible.length === 0 ? (
        <EmptyState
          icon={<Package className="size-6" />}
          title="No products yet"
          description="Add your first piece — good photos and an honest description sell best."
          action={{ href: '/creator/products/new', label: 'Add a product' }}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs tracking-wider text-muted uppercase">
              <tr>
                <th className="p-4 font-medium">Product</th>
                <th className="p-4 font-medium">Price</th>
                <th className="p-4 font-medium">Stock</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((p) => (
                <tr key={p.id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-paper">
                        {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/creator/products/${p.id}/edit`} className="line-clamp-1 font-medium hover:text-accent">
                          {p.title}
                        </Link>
                        <p className="text-muted">{categoryLabel(p.category)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">{formatTk(p.price)}</td>
                  <td className="p-4">{p.stock}</td>
                  <td className="p-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <Link href={`/creator/products/${p.id}/edit`} className="mr-4 text-accent hover:underline">
                      Edit
                    </Link>
                    <ArchiveButton productId={p.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {archived.length > 0 && (
        <p className="mt-4 text-sm text-muted">
          {archived.length} archived product{archived.length === 1 ? '' : 's'} hidden.
        </p>
      )}
    </>
  )
}
