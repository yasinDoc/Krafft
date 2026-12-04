import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { CartView } from './cart-view'

export const metadata: Metadata = { title: 'Your cart', robots: { index: false } }

export default async function CartPage() {
  const t = await getT()
  return (
    <div className="container-page py-10">
      <h1 className="mb-8 text-4xl font-semibold">{t('cart.title')}</h1>
      <CartView />
    </div>
  )
}
