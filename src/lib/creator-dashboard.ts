import { supabase } from './supabase'

type CreatorProfileRow = {
  shop_name: string | null
}

type CreatorProductRow = {
  id: string
  title: string
  category: string | null
  price: number | null
  stock: number | null
  status: string | null
  views: number | null
  images: string[] | null
}

type CreatorOrderItemRow = {
  order_id: string | null
  quantity: number | null
  unit_price: number | null
  creator_payout: number | null
  created_at: string | null
}

type CreatorPayoutRow = {
  amount: number | null
  status: string | null
}

export type CreatorProductSummary = {
  id: string
  title: string
  category: string
  priceLabel: string
  stock: number
  status: string
  imageUrl?: string
}

export type CreatorDashboardData = {
  shopName: string
  totalProducts: number
  ordersThisMonth: number
  earnings: number
  storeViews: number
  nextPayout: number
  activeCount: number
  draftCount: number
  soldOutCount: number
}

export type CreatorProductsResult = {
  products: CreatorProductSummary[]
  totalProducts: number
  draftCount: number
  soldOutCount: number
}

function formatPrice(value: number | null | undefined) {
  return `Tk ${new Intl.NumberFormat('en-BD').format(value ?? 0)}`
}

function normalizeRows<T extends Record<string, unknown>>(rows: T[] | null) {
  return rows ?? []
}

export async function loadCreatorProducts(userId: string): Promise<CreatorProductsResult> {
  const { data, error } = await supabase
    .from('products')
    .select('id, title, category, price, stock, status, images, views, created_at')
    .eq('creator_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  const products = normalizeRows(data as CreatorProductRow[]).map((product) => ({
    id: product.id,
    title: product.title,
    category: product.category ?? 'uncategorized',
    priceLabel: formatPrice(product.price),
    stock: product.stock ?? 0,
    status: product.status ?? 'draft',
    imageUrl: product.images?.[0],
  }))

  return {
    products,
    totalProducts: products.length,
    draftCount: products.filter((product) => product.status === 'draft').length,
    soldOutCount: products.filter((product) => product.status === 'sold_out').length,
  }
}

export async function loadCreatorDashboard(userId: string): Promise<CreatorDashboardData> {
  const [profileResult, productsResult, orderItemsResult, payoutsResult] = await Promise.all([
    supabase.from('creator_profiles').select('shop_name').eq('id', userId).maybeSingle(),
    supabase.from('products').select('id, status, views').eq('creator_id', userId),
    supabase.from('order_items').select('order_id, quantity, unit_price, creator_payout, created_at').eq('creator_id', userId),
    supabase.from('payouts').select('amount, status').eq('creator_id', userId),
  ])

  if (profileResult.error) {
    throw profileResult.error
  }

  if (productsResult.error) {
    throw productsResult.error
  }

  if (orderItemsResult.error) {
    throw orderItemsResult.error
  }

  if (payoutsResult.error) {
    throw payoutsResult.error
  }

  const products = normalizeRows(productsResult.data as CreatorProductRow[])
  const orderItems = normalizeRows(orderItemsResult.data as CreatorOrderItemRow[])
  const payouts = normalizeRows(payoutsResult.data as CreatorPayoutRow[])

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const monthlyOrderIds = new Set(
    orderItems
      .filter((orderItem) => Boolean(orderItem.created_at) && new Date(orderItem.created_at ?? '').getTime() >= startOfMonth.getTime())
      .map((orderItem) => orderItem.order_id)
      .filter((orderId): orderId is string => Boolean(orderId)),
  )

  const earnings = orderItems.reduce((total, orderItem) => total + (orderItem.creator_payout ?? 0), 0)
  const storeViews = products.reduce((total, product) => total + (product.views ?? 0), 0)
  const nextPayout = payouts
    .filter((payout) => payout.status === 'pending')
    .reduce((total, payout) => total + (payout.amount ?? 0), 0)

  const profileData = profileResult.data as CreatorProfileRow | null

  return {
    shopName: profileData?.shop_name ?? 'Your shop',
    totalProducts: products.length,
    ordersThisMonth: monthlyOrderIds.size,
    earnings,
    storeViews,
    nextPayout,
    activeCount: products.filter((product) => product.status === 'active').length,
    draftCount: products.filter((product) => product.status === 'draft').length,
    soldOutCount: products.filter((product) => product.status === 'sold_out').length,
  }
}

export async function loadCreatorOrders(userId: string) {
  const { data: orderItemsData, error: orderItemsError } = await supabase
    .from('order_items')
    .select('order_id,product_id,quantity,unit_price,created_at')
    .eq('creator_id', userId)
    .order('created_at', { ascending: false })

  if (orderItemsError) {
    throw orderItemsError
  }

  const orderItems = normalizeRows(orderItemsData as any[])

  const productIds = Array.from(new Set(orderItems.map((i) => (i as any).product_id).filter(Boolean)))
  const orderIds = Array.from(new Set(orderItems.map((i) => i.order_id).filter(Boolean)))

  const { data: productsData } = await supabase.from('products').select('id,title').in('id', productIds)
  const { data: ordersData } = await supabase.from('orders').select('id,status,tracking,total_amount').in('id', orderIds)

  const productsMap = new Map((productsData ?? []).map((p: any) => [p.id, p.title]))
  const ordersMap = new Map((ordersData ?? []).map((o: any) => [o.id, o]))

  const results = orderItems.map((item) => ({
    orderId: item.order_id,
    productId: (item as any).product_id,
    title: productsMap.get((item as any).product_id) ?? 'Product',
    quantity: item.quantity ?? 0,
    priceLabel: formatPrice(item.unit_price ?? 0),
    status: ordersMap.get(item.order_id as any)?.status ?? 'unknown',
    tracking: ordersMap.get(item.order_id as any)?.tracking ?? '',
  }))

  return results
}

export async function loadCreatorEarnings(userId: string) {
  const { data: orderItemsData, error: orderItemsError } = await supabase
    .from('order_items')
    .select('product_id,quantity,unit_price,creator_payout')
    .eq('creator_id', userId)

  if (orderItemsError) {
    throw orderItemsError
  }

  const orderItems = normalizeRows(orderItemsData as any[])

  const productIds = Array.from(new Set(orderItems.map((i) => (i as any).product_id).filter(Boolean)))
  const { data: productsData } = await supabase.from('products').select('id,title').in('id', productIds)
  const productsMap = new Map((productsData ?? []).map((p: any) => [p.id, p.title]))

  const aggregated = new Map<string, { sold: number; gross: number; payout: number }>()

  for (const item of orderItems) {
    const pid = (item as any).product_id as string
    const qty = item.quantity ?? 0
    const gross = (item.unit_price ?? 0) * qty
    const payout = item.creator_payout ?? 0

    const prev = aggregated.get(pid) ?? { sold: 0, gross: 0, payout: 0 }
    prev.sold += qty
    prev.gross += gross
    prev.payout += payout
    aggregated.set(pid, prev)
  }

  const productBreakdown = Array.from(aggregated.entries()).map(([productId, stats]) => ({
    product: productsMap.get(productId) ?? 'Product',
    sold: stats.sold,
    gross: `Tk ${new Intl.NumberFormat('en-BD').format(stats.gross)}`,
    payout: `Tk ${new Intl.NumberFormat('en-BD').format(stats.payout)}`,
  }))

  const { data: payoutsData } = await supabase.from('payouts').select('date,method,amount,status').eq('creator_id', userId).order('date', { ascending: false })

  return {
    productBreakdown,
    payouts: normalizeRows(payoutsData as any[]).map((p: any) => ({ date: p.date, method: p.method, amount: `Tk ${p.amount}`, status: p.status })),
  }
}
