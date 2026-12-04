import type { Metadata } from 'next'
import { requireViewer } from '@/lib/auth'
import { getT } from '@/lib/i18n/server'
import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import { CheckoutForm } from './checkout-form'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default async function CheckoutPage() {
  const viewer = await requireViewer('/checkout')
  const t = await getT()
  return (
    <div className="container-page py-10">
      <h1 className="mb-8 text-4xl font-semibold">{t('checkout.title')}</h1>
      <CheckoutForm
        onlinePayments={isOnlinePaymentEnabled()}
        defaults={{ name: viewer.profile.full_name ?? '', phone: viewer.profile.phone ?? '' }}
      />
    </div>
  )
}
