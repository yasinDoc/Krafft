import { ProductForm } from '@/components/creator/product-form'
import { PageHeader } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'

export const metadata = { title: 'Add product' }

export default async function NewProductPage() {
  const { creator } = await requireCreator()
  return (
    <>
      <PageHeader eyebrow="Products" title="Add a product" />
      <ProductForm commissionRate={Number(creator.commission_rate)} shopApproved={creator.status === 'approved'} />
    </>
  )
}
