'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { AlertTriangle, ExternalLink, Loader2, RefreshCw, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, FormMessage, Input, Select, SubmitButton } from '@/components/ui/form'
import { bookShipment, pathaoCities, pathaoZones, refreshShipment } from '@/lib/actions/courier'
import { SHIPMENT_STATUS_LABELS, trackingUrl } from '@/lib/couriers/links'
import type { ActionState } from '@/lib/errors'
import { formatTk } from '@/lib/format'
import { site } from '@/lib/site'
import type { CourierId, ShipmentStatus } from '@/types/database'
import { FulfillmentForm } from './fulfillment-form'

const NAMES: Record<CourierId, string> = { steadfast: 'Steadfast', pathao: 'Pathao' }
type Place = { id: number; name: string }

/** Best guess of the Pathao city for a free-text city ("Dhaka", "dhaka city", "Chattogram"…). */
function guessCity(cities: Place[], text: string) {
  const t = text.trim().toLowerCase()
  if (!t) return undefined
  const aliases: Record<string, string> = { chittagong: 'chattogram', comilla: 'cumilla', barisal: 'barishal', jessore: 'jashore', bogra: 'bogura' }
  const want = aliases[t] ?? t
  return (
    cities.find((c) => c.name.toLowerCase() === want) ??
    cities.find((c) => want.startsWith(c.name.toLowerCase()) || c.name.toLowerCase().startsWith(want))
  )?.id
}

export function BookingPanel({
  itemId,
  orderId,
  orderNumber,
  couriers,
  codAmount,
  itemCount,
  shippingCity,
}: {
  itemId: string
  orderId: string
  orderNumber: string
  couriers: CourierId[]
  codAmount: number
  itemCount: number
  shippingCity: string
}) {
  const [courier, setCourier] = useState<CourierId>(couriers[0]!)
  const [confirming, setConfirming] = useState(false)
  const [state, action] = useActionState(async (prev: ActionState<{ consignmentId: string }>, formData: FormData) => {
    const result = await bookShipment(prev, formData)
    if (result?.ok) toast.success(result.message ?? 'Booked.')
    else setConfirming(false)
    return result
  }, null)
  const fields = state && !state.ok ? state.fields : undefined

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <form action={action} className="space-y-3" noValidate>
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="courier" value={courier} />
        <p className="flex items-start gap-2 text-sm">
          <Truck className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
          <span>
            Book one parcel for {itemCount === 1 ? 'this item' : `all ${itemCount} items in ${orderNumber}`}.{' '}
            {codAmount > 0 ? (
              <>
                The courier collects <strong>{formatTk(codAmount)}</strong> from the buyer.
              </>
            ) : (
              <>Paid online: the courier collects nothing.</>
            )}
          </span>
        </p>

        {couriers.length > 1 && (
          <div role="radiogroup" aria-label="Courier" className="flex gap-2">
            {couriers.map((c) => (
              <Button
                key={c}
                type="button"
                size="sm"
                role="radio"
                aria-checked={courier === c}
                variant={courier === c ? 'dark' : 'outline'}
                onClick={() => {
                  setCourier(c)
                  setConfirming(false)
                }}
              >
                {NAMES[c]}
              </Button>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
          <Field label="Weight (kg)" name={`weightKg-${orderId}`} error={fields?.weightKg}>
            <Input id={`weightKg-${orderId}`} name="weightKg" type="number" step="0.1" min="0.1" max="10" defaultValue="0.5" className="h-10" />
          </Field>
          <Field label="Note for the rider" name={`note-${orderId}`} optional error={fields?.note}>
            <Input id={`note-${orderId}`} name="note" maxLength={200} placeholder="e.g. Fragile, call before delivery" className="h-10" />
          </Field>
        </div>

        {courier === 'pathao' && <PathaoPlacePicker orderId={orderId} shippingCity={shippingCity} fields={fields} />}

        <FormMessage state={state && !state.ok ? state : null} />

        {confirming ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-paper p-3">
            <p className="flex-1 text-sm">
              Book with {NAMES[courier]}
              {codAmount > 0 ? `, collect ${formatTk(codAmount)}` : ''}? This creates the parcel in your {NAMES[courier]} account.
            </p>
            <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Back
            </Button>
            <SubmitButton size="sm" pendingText="Booking…">
              Confirm booking
            </SubmitButton>
          </div>
        ) : (
          <Button type="button" size="sm" onClick={() => setConfirming(true)}>
            Book with {NAMES[courier]}
          </Button>
        )}
      </form>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Booked it yourself or using another courier? Enter the tracking number by hand</summary>
        <FulfillmentForm itemId={itemId} current="processing" />
      </details>
    </div>
  )
}

function PathaoPlacePicker({
  orderId,
  shippingCity,
  fields,
}: {
  orderId: string
  shippingCity: string
  fields?: Record<string, string>
}) {
  const [cities, setCities] = useState<Place[] | null>(null)
  const [zones, setZones] = useState<Place[] | null>(null)
  const [cityId, setCityId] = useState<number | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [loadingZones, startZones] = useTransition()

  function loadZones(id: number) {
    setCityId(id)
    setZones(null)
    startZones(async () => {
      const res = await pathaoZones(id)
      if (res?.ok) setZones(res.data ?? [])
      else setError(res?.error ?? 'Couldn’t load zones.')
    })
  }

  useEffect(() => {
    let live = true
    pathaoCities().then((res) => {
      if (!live) return
      if (!res?.ok) return setError(res?.error ?? 'Couldn’t load cities.')
      const list = res.data ?? []
      setCities(list)
      const guess = guessCity(list, shippingCity)
      if (guess) loadZones(guess)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per panel
  }, [])

  if (error) return <FormMessage state={{ ok: false, error }} />
  if (!cities) return <Loader2 className="size-5 animate-spin text-muted" aria-label="Loading Pathao cities" />

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Pathao city" name={`cityId-${orderId}`} error={fields?.cityId} hint={`Buyer wrote: ${shippingCity}`}>
        <Select
          id={`cityId-${orderId}`}
          name="cityId"
          value={cityId ?? ''}
          onChange={(e) => e.target.value && loadZones(Number(e.target.value))}
          className="h-10"
          required
        >
          <option value="" disabled>
            Choose a city…
          </option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Pathao zone" name={`zoneId-${orderId}`} error={fields?.zoneId}>
        <Select id={`zoneId-${orderId}`} name="zoneId" defaultValue="" key={cityId ?? 'none'} disabled={!zones} className="h-10" required>
          <option value="" disabled>
            {loadingZones ? 'Loading…' : cityId ? 'Choose a zone…' : 'Choose a city first'}
          </option>
          {zones?.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  )
}

/** A booked parcel: courier status, tracking link and a manual "check now". */
export function ShipmentPanel({
  orderId,
  courier,
  status,
  courierStatus,
  consignmentId,
  trackingCode,
}: {
  orderId: string
  courier: CourierId
  status: ShipmentStatus
  courierStatus: string | null
  consignmentId: string | null
  trackingCode: string | null
}) {
  const [pending, start] = useTransition()
  const link = trackingUrl(courier, trackingCode)
  const attention = status === 'returned' || status === 'cancelled' || status === 'partial_delivered'

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1">
          {NAMES[courier]} · <span className="font-mono">{consignmentId}</span> ·{' '}
          <strong>{SHIPMENT_STATUS_LABELS[status] ?? status}</strong>
          {courierStatus && <span className="text-muted"> ({courierStatus})</span>}
        </p>
        {link && (
          <Button asChild size="sm" variant="ghost">
            <a href={link} target="_blank" rel="noopener noreferrer">
              Track <ExternalLink aria-hidden />
            </a>
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          aria-busy={pending}
          onClick={() =>
            start(async () => {
              const res = await refreshShipment(orderId)
              if (res?.ok) toast.success(res.message ?? 'Updated.')
              else if (res) toast.error(res.error)
            })
          }
        >
          <RefreshCw className={pending ? 'animate-spin' : undefined} aria-hidden /> Check status
        </Button>
      </div>
      {attention ? (
        <p className="flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2 text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {NAMES[courier]} reports: {SHIPMENT_STATUS_LABELS[status]?.toLowerCase()}. Krafft doesn&apos;t handle returns
            automatically yet. Email{' '}
            <a href={`mailto:${site.supportEmail}?subject=${encodeURIComponent(`Parcel ${consignmentId ?? ''}`)}`} className="underline">
              {site.supportEmail}
            </a>{' '}
            so we can sort out the order.
          </span>
        </p>
      ) : (
        <p className="text-muted">Marked delivered automatically when {NAMES[courier]} confirms delivery.</p>
      )}
    </div>
  )
}
