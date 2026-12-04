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
import { useT } from '@/lib/i18n/client'
import { cartTotals, PAYMENT_WINDOW_MINUTES, SHIPPING_AREAS, type ShippingArea } from '@/lib/pricing'

export function CheckoutForm({
  onlinePayments,
  defaults,
}: {
  onlinePayments: boolean
  defaults: { name: string; phone: string }
}) {
  const router = useRouter()
  const t = useT()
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
      <EmptyState title={t('cart.empty.title')} description={t('checkout.empty.body')} action={{ href: '/products', label: t('checkout.empty.cta') }} />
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
          <h2 className="text-xl font-semibold">{t('checkout.delivery')}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t('checkout.name')} name="name" error={fields?.name}>
              <Input name="name" defaultValue={defaults.name} autoComplete="name" required />
            </Field>
            <Field label={t('checkout.phone')} name="phone" error={fields?.phone} hint={t('checkout.phoneHint')}>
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
          <Field label={t('checkout.address')} name="address" error={fields?.address} hint={t('checkout.addressHint')}>
            <Textarea name="address" rows={3} autoComplete="street-address" required className="min-h-20" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t('checkout.city')} name="city" error={fields?.city}>
              <Input name="city" autoComplete="address-level2" required />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{t('checkout.area')}</legend>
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
                    <span className="font-medium">{t(`checkout.area.${key}`)}</span>
                    <span className="text-xs text-muted">
                      {t('checkout.perShop', { fee: formatTk(SHIPPING_AREAS[key].fee), eta: SHIPPING_AREAS[key].eta })}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <Field label={t('checkout.notes')} name="notes" optional={t('checkout.optional')} error={fields?.notes}>
            <Input name="notes" placeholder={t('checkout.notesPlaceholder')} />
          </Field>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="text-xl font-semibold">{t('checkout.payment')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <PaymentOption
              value="sslcommerz"
              current={method}
              onSelect={setMethod}
              disabled={!onlinePayments}
              icon={<CreditCard className="size-5" />}
              title={t('checkout.payOnline')}
              description={onlinePayments ? t('checkout.payOnlineHint') : t('checkout.payOnlineOff')}
            />
            <PaymentOption
              value="cod"
              current={method}
              onSelect={setMethod}
              icon={<Banknote className="size-5" />}
              title={t('checkout.cod')}
              description={t('checkout.codHint')}
            />
          </div>
          {method === 'sslcommerz' && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Lock className="size-3.5" aria-hidden /> {t('checkout.gatewayNote', { n: PAYMENT_WINDOW_MINUTES })}
            </p>
          )}
        </section>
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-semibold">{t('checkout.yourOrder')}</h2>
        <ul className="mt-5 space-y-4">
          {lines.map((l) => (
            <li key={l.productId} className="flex gap-3 text-sm">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-medium">{l.title}</p>
                <p className="text-muted">
                  {l.shopName} · {t('checkout.qty', { n: l.quantity })}
                </p>
              </div>
              <p className="whitespace-nowrap">{formatTk(l.price * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.subtotal')}</dt>
            <dd>{formatTk(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">
              {t('checkout.deliveryShops', { n: totals.shops })}
            </dt>
            <dd>{formatTk(totals.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>{t('checkout.total')}</dt>
            <dd>{formatTk(totals.total)}</dd>
          </div>
        </dl>
        <input type="hidden" name="paymentMethod" value={method} />
        <SubmitButton size="lg" className="mt-6 w-full" pendingText={t('checkout.placing')}>
          {method === 'cod' ? t('checkout.placeOrder') : t('checkout.pay', { amount: formatTk(totals.total) })}
        </SubmitButton>
        <p className="mt-3 text-center text-xs text-muted">{t('checkout.confirmNote')}</p>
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
