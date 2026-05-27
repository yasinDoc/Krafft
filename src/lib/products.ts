import { supabase } from './supabase'

export const productCategories = ['fashion', 'beauty', 'handcraft'] as const
export const productStatuses = ['draft', 'active', 'paused', 'sold_out'] as const

export type ProductCategory = (typeof productCategories)[number]
export type ProductStatus = (typeof productStatuses)[number]

export type ProductFormValues = {
  title: string
  description: string
  price: string
  category: ProductCategory
  stock: string
  status: ProductStatus
  images: string[]
}

function toNumber(value: string) {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

export async function saveCreatorProduct(values: ProductFormValues, productId?: string) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) {
    throw authError
  }

  if (!user) {
    throw new Error('You need to sign in before saving a product.')
  }

  const payload = {
    creator_id: user.id,
    title: values.title.trim(),
    description: values.description.trim(),
    price: toNumber(values.price),
    category: values.category,
    stock: toNumber(values.stock),
    status: values.status,
    images: values.images,
  } as any

  const supabaseAny = supabase as any

  if (productId) {
    const { data, error } = await supabaseAny.from('products').update(payload).eq('id', productId).select('id').single()

    if (error) {
      throw error
    }

    return data
  }

  const { data, error } = await supabaseAny.from('products').insert(payload).select('id').single()

  if (error) {
    throw error
  }

  return data
}
