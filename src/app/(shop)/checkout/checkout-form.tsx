'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useRef, useState } from 'react'
import { Banknote, CreditCard, Lock } from 'lucide-react'
import { useSyncedCart } from '@/components/cart/use-synced-cart'
import { Field, FormMessage, Input, SubmitButton, Textarea } from '@/components/ui/form'
import { EmptyState, Skeleton } from '@/components/ui/misc'
import { cn } from '@/components/ui/utils'
import { placeOrder } from '@/lib/actions/orders'
import { formatTk } from '@/lib/format'
import { cartTotals, PAYMENT_WINDOW_MINUTES, SHIPPING_AREAS, type ShippingArea } from '@/lib/pricing'

export function CheckoutForm({
  onlinePayments,
  defaults,
}: {
  onlinePayments: boolean
  defaults: { name: string; phone: string }
}) {
  const router = useRouter()
  const { lines, ready, synced, clear } = useSyncedCart()
  const [area, setArea] = useState<ShippingArea>('inside_dhaka')
  const [method, setMethod] = useState<'sslcommerz' | 'cod'>(onlinePayments ? 'sslcommerz' : 'cod')
  const [state, action] = useActionState(placeOrder, null)
  const handled = useRef<unknown>(null)

  useEffect(() => {
    if (state?.ok && state.data && handled.current !== state) {
      handled.current = state
      clear()
      const url = state.data.redirectUrl
      if (url.startsWith('/')) router.replace(url)
      else window.location.assign(url) // payment gateway
    }
  }, [state, clear, router])

  if (!ready || !synced) return <Skeleton className="h-96" />
  if (lines.length === 0 && !state?.ok) {
    return (
      <EmptyState title="Your cart is empty" description="Add something you love first." action={{ href: '/products', label: 'Browse products' }} />
    )
  }

  const totals = cartTotals(lines, area)
  const fields = state && !state.ok ? state.fields : undefined
  const items = JSON.stringify(lines.map((l) => ({ productId: l.productId, quantity: l.quantity })))

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_380px]" noValidate>
      <input type="hidden" name="items" value={items} />
      <div className="space-y-8">
        <FormMessage state={state} />
        {fields?.items && <p className="text-sm text-danger">{fields.items}</p>}

        <section className="card space-y-5 p-6">
          <h2 className="text-xl font-semibold">Delivery details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="name" error={fields?.name}>
              <Input name="name" defaultValue={defaults.name} autoComplete="name" required />
            </Field>
            <Field label="Mobile number" name="phone" error={fields?.phone} hint="The courier will call this number.">
              <Input
                name="phone"
                type="tel"
                inputMode="tel"
                defaultValue={defaults.phone}
                placeholder="01XXXXXXXXX"
                autoComplete="tel"
                required
              />
            </Field>
          </div>
          <Field label="Address" name="address" error={fields?.address} hint="House, road, area and landmark.">
            <Textarea name="address" rows={3} autoComplete="street-address" required className="min-h-20" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="City / District" name="city" error={fields?.city}>
              <Input name="city" autoComplete="address-level2" required />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Delivery area</legend>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SHIPPING_AREAS) as ShippingArea[]).map((key) => (
                  <label
                    key={key}
                    className={cn(
                      'flex cursor-pointer flex-col rounded-xl border px-3 py-2 text-sm transition',
                      area === key ? 'border-accent bg-accent-soft' : 'border-line bg-white',
                    )}
                  >
                    <input
                      type="radio"
                      name="area"
                      value={key}
                      checked={area === key}
                      onChange={() => setArea(key)}
                      className="sr-only"
                    />
                    <span className="font-medium">{SHIPPING_AREAS[key].label}</span>
                    <span className="text-xs text-muted">
                      {formatTk(SHIPPING_AREAS[key].fee)}/shop · {SHIPPING_AREAS[key].eta}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <Field label="Notes for the creators" name="notes" optional error={fields?.notes}>
            <Input name="notes" placeholder="e.g. gift — please don't include the price" />
          </Field>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="text-xl font-semibold">Payment</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <PaymentOption
              value="sslcommerz"
              current={method}
              onSelect={setMethod}
              disabled={!onlinePayments}
              icon={<CreditCard className="size-5" />}
              title="Pay online"
              description={onlinePayments ? 'bKash, Nagad, Rocket or card via SSLCommerz' : 'Temporarily unavailable'}
            />
            <PaymentOption
              value="cod"
              current={method}
              onSelect={setMethod}
              icon={<Banknote className="size-5" />}
              title="Cash on delivery"
              description="Pay the courier when it arrives"
            />
          </div>
          {method === 'sslcommerz' && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Lock className="size-3.5" aria-hidden /> You&apos;ll be taken to SSLCommerz&apos;s secure page. Items are
              held for {PAYMENT_WINDOW_MINUTES} minutes.
            </p>
          )}
        </section>
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-semibold">Your order</h2>
        <ul className="mt-5 space-y-4">
          {lines.map((l) => (
            <li key={l.productId} className="flex gap-3 text-sm">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-medium">{l.title}</p>
                <p className="text-muted">
                  {l.shopName} · Qty {l.quantity}
                </p>
              </div>
              <p className="whitespace-nowrap">{formatTk(l.price * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatTk(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">
              Delivery ({totals.shops} shop{totals.shops === 1 ? '' : 's'})
            </dt>
            <dd>{formatTk(totals.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatTk(totals.total)}</dd>
          </div>
        </dl>
        <input type="hidden" name="paymentMethod" value={method} />
        <SubmitButton size="lg" className="mt-6 w-full" pendingText="Placing order…">
          {method === 'cod' ? 'Place order' : `Pay ${formatTk(totals.total)}`}
        </SubmitButton>
        <p className="mt-3 text-center text-xs text-muted">Prices and stock are confirmed when you place the order.</p>
      </aside>
    </form>
  )
}

function PaymentOption({
  value,
  current,
  onSelect,
  disabled,
  icon,
  title,
  description,
}: {
  value: 'sslcommerz' | 'cod'
  current: string
  onSelect: (v: 'sslcommerz' | 'cod') => void
  disabled?: boolean
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer gap-3 rounded-xl border p-4 transition',
        current === value ? 'border-accent bg-accent-soft' : 'border-line bg-white',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input
        type="radio"
        name="paymentChoice"
        value={value}
        checked={current === value}
        disabled={disabled}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      <span className="text-accent">{icon}</span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-xs text-muted">{description}</span>
      </span>
    </label>
  )
}
