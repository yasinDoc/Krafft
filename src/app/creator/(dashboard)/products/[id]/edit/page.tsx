import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProductForm } from '@/components/creator/product-form'
import { PageHeader } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Edit product' }

export default async function EditProductPage({ params }: PageProps<'/creator/products/[id]/edit'>) {
  const { id } = await params
  const { id: userId, creator } = await requireCreator()
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const supabase = await createClient()
  const { data: product } = await supabase
    .from('products')
    .select('id, title, description, price, category, stock, status, images, image_alts')
    .eq('id', id)
    .eq('creator_id', userId)
    .maybeSingle()
  if (!product) notFound()

  return (
    <>
      <PageHeader
        eyebrow="Products"
        title="Edit product"
        actions={
          product.status === 'active' || product.status === 'sold_out' ? (
            <Link href={`/products/${product.id}`} className="text-sm text-accent hover:underline">
              View live →
            </Link>
          ) : undefined
        }
      />
      <ProductForm
        product={product}
        commissionRate={Number(creator.commission_rate)}
        shopApproved={creator.status === 'approved'}
      />
    </>
  )
}
