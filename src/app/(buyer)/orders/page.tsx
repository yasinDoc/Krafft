// src/app/(buyer)/orders/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { getBuyerOrders } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui'
import { Calendar, Package, CreditCard, Truck, CheckCircle, Clock } from 'lucide-react'

export const dynamic = 'force-dynamic'

// Mock buyer ID for now - in real implementation this would come from auth
const MOCK_BUYER_ID = 'mock-buyer-id'

function getStatusIcon(status: string) {
  switch (status) {
    case 'pending':
      return <Clock className="w-4 h-4" />
    case 'paid':
      return <CreditCard className="w-4 h-4" />
    case 'shipped':
      return <Truck className="w-4 h-4" />
    case 'delivered':
      return <CheckCircle className="w-4 h-4" />
    default:
      return <Package className="w-4 h-4" />
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'pending':
      return 'bg-gold/10 text-gold border border-gold/20'
    case 'paid':
      return 'bg-sage/10 text-sage border border-sage/20'
    case 'shipped':
      return 'bg-terracotta/10 text-terracotta border border-terracotta/20'
    case 'delivered':
      return 'bg-umber/10 text-umber border border-umber/20'
    default:
      return 'bg-stone/10 text-stone border border-stone/20'
  }
}

function OrderCard({ order }: { order: any }) {
  const orderDate = new Date(order.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  const totalItems = order.order_items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0

  return (
    <div className="bg-sand rounded-lg border border-stone/10 p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-display text-lg font-semibold text-ink">
              Order #{order.id.slice(-8)}
            </h3>
            <Badge className={getStatusColor(order.status)}>
              <div className="flex items-center gap-1">
                {getStatusIcon(order.status)}
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </div>
            </Badge>
          </div>
          <div className="flex items-center text-sm text-stone">
            <Calendar className="w-4 h-4 mr-1" />
            {orderDate}
          </div>
        </div>
        <div className="text-right">
          <div className="font-display text-lg font-semibold text-terracotta">
            Tk {order.total_amount}
          </div>
          <div className="text-sm text-stone">
            {totalItems} item{totalItems !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Order Items Preview */}
      <div className="space-y-3 mb-4">
        {order.order_items?.slice(0, 2).map((item: any) => (
          <div key={item.id} className="flex items-center gap-3">
            <div className="w-12 h-12 bg-stone/5 rounded-md overflow-hidden flex-shrink-0">
              {item.product?.images?.[0] && (
                <img
                  src={item.product.images[0]}
                  alt={item.product.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-ink truncate">
                {item.product?.title}
              </h4>
              <p className="text-xs text-stone">
                by {item.product?.creator?.shop_name}
              </p>
            </div>
            <div className="text-sm text-ink font-medium">
              Tk {item.price} × {item.quantity}
            </div>
          </div>
        ))}

        {order.order_items && order.order_items.length > 2 && (
          <div className="text-sm text-stone">
            +{order.order_items.length - 2} more item{order.order_items.length - 2 !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center pt-4 border-t border-stone/20">
        <Link
          href={`/orders/${order.id}`}
          className="text-terracotta hover:text-umber text-sm font-medium transition-colors"
        >
          View Details →
        </Link>
        {order.status === 'delivered' && (
          <button className="text-stone hover:text-ink text-sm font-medium transition-colors">
            Leave Review
          </button>
        )}
      </div>
    </div>
  )
}

async function OrdersList() {
  // Check if Supabase is configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-stone/40 mx-auto mb-4" />
        <h3 className="font-display text-lg font-medium text-ink mb-2">Database not configured</h3>
        <p className="text-stone">
          Please configure your Supabase credentials to view orders.
        </p>
      </div>
    )
  }

  try {
    // TODO: Replace with actual buyer ID from authentication
    const orders = (await getBuyerOrders(MOCK_BUYER_ID)) as any[]

    if (!orders || orders.length === 0) {
      return (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-stone/40 mx-auto mb-4" />
          <h3 className="font-display text-lg font-medium text-ink mb-2">No orders yet</h3>
          <p className="text-stone mb-6">
            You haven't placed any orders yet. Start shopping to see your order history here.
          </p>
          <Link
            href="/"
            className="inline-flex items-center px-6 py-3 bg-terracotta text-parchment rounded-md hover:bg-umber transition-colors font-medium"
          >
            Start Shopping
          </Link>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </div>
    )
  } catch (error) {
    console.error('Error fetching orders:', error)
    return (
      <div className="text-center py-12">
        <h3 className="font-display text-lg font-medium text-ink mb-2">Unable to load orders</h3>
        <p className="text-stone">
          Please try again later or contact support if the problem persists.
        </p>
      </div>
    )
  }
}

export default function OrdersPage() {
  return (
    <div className="min-h-screen bg-parchment">
      {/* Header */}
      <header className="bg-ink text-parchment shadow-sm border-b border-stone/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold text-parchment">My Orders</h1>
              <p className="text-stone/80 mt-1">
                Track your order history and view past purchases
              </p>
            </div>
            <Link
              href="/"
              className="text-stone/80 hover:text-parchment font-medium transition-colors"
            >
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </header>

      {/* Orders List */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Suspense fallback={
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-sand rounded-lg border border-stone/10 p-6">
                <div className="animate-pulse">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-32 bg-stone/10" />
                      <Skeleton className="h-4 w-24 bg-stone/10" />
                    </div>
                    <div className="text-right space-y-2">
                      <Skeleton className="h-6 w-20 bg-stone/10" />
                      <Skeleton className="h-4 w-16 bg-stone/10" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-full bg-stone/10" />
                    <Skeleton className="h-12 w-full bg-stone/10" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        }>
          <OrdersList />
        </Suspense>
      </main>
    </div>
  )
}