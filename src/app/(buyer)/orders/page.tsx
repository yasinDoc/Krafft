// src/app/(buyer)/orders/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { getBuyerOrders } from '@/lib/supabase'
import { Badge } from '@/components/ui'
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
      return 'bg-yellow-100 text-yellow-800'
    case 'paid':
      return 'bg-blue-100 text-blue-800'
    case 'shipped':
      return 'bg-purple-100 text-purple-800'
    case 'delivered':
      return 'bg-green-100 text-green-800'
    default:
      return 'bg-gray-100 text-gray-800'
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
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-gray-900">
              Order #{order.id.slice(-8)}
            </h3>
            <Badge className={getStatusColor(order.status)}>
              <div className="flex items-center gap-1">
                {getStatusIcon(order.status)}
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </div>
            </Badge>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="w-4 h-4 mr-1" />
            {orderDate}
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold text-gray-900">
            Tk {order.total_amount}
          </div>
          <div className="text-sm text-gray-600">
            {totalItems} item{totalItems !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Order Items Preview */}
      <div className="space-y-3 mb-4">
        {order.order_items?.slice(0, 2).map((item: any) => (
          <div key={item.id} className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
              {item.product?.images?.[0] && (
                <img
                  src={item.product.images[0]}
                  alt={item.product.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-gray-900 truncate">
                {item.product?.title}
              </h4>
              <p className="text-xs text-gray-600">
                by {item.product?.creator?.shop_name}
              </p>
            </div>
            <div className="text-sm text-gray-900">
              Tk {item.price} × {item.quantity}
            </div>
          </div>
        ))}

        {order.order_items && order.order_items.length > 2 && (
          <div className="text-sm text-gray-600">
            +{order.order_items.length - 2} more item{order.order_items.length - 2 !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center pt-4 border-t border-gray-200">
        <Link
          href={`/orders/${order.id}`}
          className="text-teal-600 hover:text-teal-700 text-sm font-medium"
        >
          View Details →
        </Link>
        {order.status === 'delivered' && (
          <button className="text-gray-600 hover:text-gray-800 text-sm font-medium">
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
        <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Database not configured</h3>
        <p className="text-gray-600">
          Please configure your Supabase credentials to view orders.
        </p>
      </div>
    )
  }

  try {
    // TODO: Replace with actual buyer ID from authentication
    const orders = await getBuyerOrders(MOCK_BUYER_ID)

    if (!orders || orders.length === 0) {
      return (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-600 mb-6">
            You haven't placed any orders yet. Start shopping to see your order history here.
          </p>
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors"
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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load orders</h3>
        <p className="text-gray-600">
          Please try again later or contact support if the problem persists.
        </p>
      </div>
    )
  }
}

export default function OrdersPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
              <p className="text-gray-600 mt-1">
                Track your order history and view past purchases
              </p>
            </div>
            <Link
              href="/"
              className="text-teal-600 hover:text-teal-700 font-medium"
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
              <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="animate-pulse">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-32" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <div className="text-right space-y-2">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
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