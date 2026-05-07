// src/app/(buyer)/orders/[id]/page.tsx
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getOrderById } from '@/lib/supabase'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui'
import {
  Calendar,
  Package,
  CreditCard,
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  Mail,
  ArrowLeft,
  Download,
  FileText
} from 'lucide-react'

export const dynamic = 'force-dynamic'

interface OrderDetailPageProps {
  params: {
    id: string
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'pending':
      return <Clock className="w-5 h-5" />
    case 'paid':
      return <CreditCard className="w-5 h-5" />
    case 'shipped':
      return <Truck className="w-5 h-5" />
    case 'delivered':
      return <CheckCircle className="w-5 h-5" />
    default:
      return <Package className="w-5 h-5" />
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

function OrderItem({ item }: { item: any }) {
  return (
    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
      <div className="w-16 h-16 bg-gray-200 rounded-md overflow-hidden flex-shrink-0">
        {item.product?.images?.[0] && (
          <img
            src={item.product.images[0]}
            alt={item.product.title}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-gray-900 truncate">
          {item.product?.title}
        </h4>
        <p className="text-sm text-gray-600">
          by {item.product?.creator?.shop_name}
        </p>
        <p className="text-sm text-gray-500">
          Category: {item.product?.category}
        </p>
      </div>
      <div className="text-right">
        <div className="font-medium text-gray-900">
          Tk {item.price} × {item.quantity}
        </div>
        <div className="text-sm text-gray-600">
          Subtotal: Tk {item.price * item.quantity}
        </div>
        <div className="text-xs text-gray-500">
          Commission: Tk {item.commission_amount}
        </div>
      </div>
    </div>
  )
}

function InvoiceView({ order }: { order: any }) {
  const orderDate = new Date(order.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

  const subtotal = order.order_items?.reduce((sum: number, item: any) =>
    sum + (item.price * item.quantity), 0) || 0
  const totalCommission = order.order_items?.reduce((sum: number, item: any) =>
    sum + item.commission_amount, 0) || 0

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 max-w-4xl mx-auto">
      {/* Invoice Header */}
      <div className="text-center mb-8 pb-4 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Krafft Invoice</h1>
        <p className="text-gray-600">Order #{order.id.slice(-8).toUpperCase()}</p>
      </div>

      {/* Order Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Order Information</h3>
          <div className="space-y-1 text-sm">
            <p><span className="font-medium">Order ID:</span> {order.id.slice(-8).toUpperCase()}</p>
            <p><span className="font-medium">Date:</span> {orderDate}</p>
            <p><span className="font-medium">Status:</span>
              <Badge className={`ml-2 ${getStatusColor(order.status)}`}>
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Shipping Address</h3>
          <div className="space-y-1 text-sm">
            <p className="font-medium">{order.shipping_name}</p>
            <p>{order.shipping_address}</p>
            <p>{order.shipping_city}</p>
            <p>{order.shipping_phone}</p>
            <p>{order.shipping_email}</p>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="mb-8">
        <h3 className="font-semibold text-gray-900 mb-4">Order Items</h3>
        <div className="space-y-3">
          {order.order_items?.map((item: any) => (
            <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-100">
              <div className="flex-1">
                <p className="font-medium">{item.product?.title}</p>
                <p className="text-sm text-gray-600">by {item.product?.creator?.shop_name}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">Tk {item.price} × {item.quantity}</p>
                <p className="text-sm text-gray-600">Tk {item.price * item.quantity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order Summary */}
      <div className="border-t border-gray-200 pt-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span>Tk {subtotal}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Platform Fee (12%):</span>
            <span>Tk {totalCommission}</span>
          </div>
          <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
            <span>Total Paid:</span>
            <span>Tk {order.total_amount}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-8 pt-4 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          Thank you for shopping with Krafft! Support local creators.
        </p>
      </div>
    </div>
  )
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  // Check if Supabase is configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Database not configured</h2>
          <p className="text-gray-600">
            Please configure your Supabase credentials to view order details.
          </p>
        </div>
      </div>
    )
  }

  try {
    const order = await getOrderById(params.id)

    // TODO: Add authentication check to ensure user can only view their own orders
    // For now, we'll allow viewing any order

    const orderDate = new Date(order.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

    const subtotal = order.order_items?.reduce((sum: number, item: any) =>
      sum + (item.price * item.quantity), 0) || 0
    const totalCommission = order.order_items?.reduce((sum: number, item: any) =>
      sum + item.commission_amount, 0) || 0

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/orders"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back to Orders
                </Link>
                <div className="h-6 w-px bg-gray-300" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Order #{order.id.slice(-8).toUpperCase()}
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Placed on {orderDate}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={getStatusColor(order.status)}>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(order.status)}
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </div>
                </Badge>
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Download Invoice
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Order Details */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Order Items */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Order Items</h2>
                <div className="space-y-4">
                  {order.order_items?.map((item: any) => (
                    <OrderItem key={item.id} item={item} />
                  ))}
                </div>
              </div>

              {/* Invoice Preview */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Invoice</h2>
                  <Button variant="outline" size="sm">
                    <FileText className="w-4 h-4 mr-2" />
                    View Full Invoice
                  </Button>
                </div>
                <InvoiceView order={order} />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Order Summary */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">Tk {subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Platform Fee:</span>
                    <span className="font-medium">Tk {totalCommission}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span>Tk {order.total_amount}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shipping Information */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Shipping Information</h3>
                <div className="space-y-3">
                  <div>
                    <p className="font-medium text-gray-900">{order.shipping_name}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-gray-600">
                      <p>{order.shipping_address}</p>
                      <p>{order.shipping_city}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{order.shipping_phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{order.shipping_email}</span>
                  </div>
                </div>
              </div>

              {/* Order Timeline */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Timeline</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Order Placed</p>
                      <p className="text-sm text-gray-600">{orderDate}</p>
                    </div>
                  </div>

                  {['paid', 'shipped', 'delivered'].includes(order.status) && (
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        order.status === 'paid' ? 'bg-blue-100' :
                        order.status === 'shipped' ? 'bg-purple-100' : 'bg-green-100'
                      }`}>
                        {order.status === 'paid' ? <CreditCard className="w-4 h-4 text-blue-600" /> :
                         order.status === 'shipped' ? <Truck className="w-4 h-4 text-purple-600" /> :
                         <CheckCircle className="w-4 h-4 text-green-600" />}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {order.status === 'paid' ? 'Payment Confirmed' :
                           order.status === 'shipped' ? 'Order Shipped' : 'Order Delivered'}
                        </p>
                        <p className="text-sm text-gray-600">Status updated</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  } catch (error) {
    console.error('Error fetching order:', error)
    notFound()
  }
}