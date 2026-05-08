// src/app/(buyer)/checkout/page.tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft } from 'lucide-react'

const mockCartItems = [
  { id: '1', title: 'Premium Leather Handbag', price: 2500, quantity: 1, image: 'https://via.placeholder.com/100x100?text=Handbag' },
  { id: '2', title: 'Handmade Organic Skincare Set', price: 1800, quantity: 2, image: 'https://via.placeholder.com/100x100?text=Skincare' },
]

export default function CheckoutPage() {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', city: '' })

  const subtotal = mockCartItems.reduce((s, it) => s + it.price * it.quantity, 0)
  const shipping = subtotal > 500 ? 0 : 100
  const tax = Math.round(subtotal * 0.05)
  const total = subtotal + shipping + tax

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      // placeholder
      alert(`Demo purchase - total Tk ${total}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-parchment">
      <header className="bg-ink text-parchment border-b border-terracotta/20">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-parchment/80">
            <ArrowLeft className="w-4 h-4" />
            Back to shopping
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <section className="lg:col-span-2 bg-sand rounded-lg p-6 border border-stone/10">
            <h2 className="text-2xl font-display font-bold text-ink mb-4">Shipping Information</h2>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="name" value={form.name} onChange={onChange} placeholder="Full name" className="px-3 py-2 border rounded" />
                <input name="email" value={form.email} onChange={onChange} placeholder="Email" className="px-3 py-2 border rounded" />
              </div>
              <input name="phone" value={form.phone} onChange={onChange} placeholder="Phone" className="px-3 py-2 border rounded w-full" />
              <textarea name="address" value={form.address} onChange={onChange} placeholder="Address" className="px-3 py-2 border rounded w-full" rows={3} />
              <input name="city" value={form.city} onChange={onChange} placeholder="City" className="px-3 py-2 border rounded w-full" />
              <button type="submit" disabled={loading} className="w-full bg-terracotta text-parchment py-3 rounded font-semibold">
                {loading ? 'Processing...' : `Pay Tk ${total}`}
              </button>
            </form>
          </section>

          <aside className="bg-sand rounded-lg p-6 border border-stone/10">
            <h3 className="text-lg font-display font-bold text-ink mb-4">Order Summary</h3>
            <div className="space-y-4">
              {mockCartItems.map(it => (
                <div key={it.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden">
                      <Image src={it.image} alt={it.title} width={48} height={48} className="object-cover" />
                    </div>
                    <div className="text-sm">
                      <div className="font-medium text-ink">{it.title}</div>
                      <div className="text-stone">Qty {it.quantity}</div>
                    </div>
                  </div>
                  <div className="text-terracotta font-semibold">Tk {it.price * it.quantity}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-stone"><span>Subtotal</span><span className="text-ink">Tk {subtotal}</span></div>
              <div className="flex justify-between text-stone"><span>Shipping</span><span className="text-ink">{shipping === 0 ? 'FREE' : `Tk ${shipping}`}</span></div>
              <div className="flex justify-between text-stone"><span>Tax</span><span className="text-ink">Tk {tax}</span></div>
              <div className="flex justify-between font-display font-bold text-terracotta text-lg"><span>Total</span><span>Tk {total}</span></div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
