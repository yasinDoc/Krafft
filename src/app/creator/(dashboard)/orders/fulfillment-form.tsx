'use client'

import { useActionState } from 'react'
import { toast } from 'sonner'
import { FormMessage, Input, Select, SubmitButton } from '@/components/ui/form'
import { updateFulfillment } from '@/lib/actions/creator'
import type { ActionState } from '@/lib/errors'

const COURIERS = ['Pathao', 'Steadfast', 'RedX', 'Paperfly', 'Sundarban Courier', 'SA Paribahan', 'eCourier', 'Hand delivery', 'Other']

export function FulfillmentForm({ itemId, current }: { itemId: string; current: 'processing' | 'shipped' }) {
  // On success the item moves to another tab and this form unmounts, so confirm
  // with a toast (which lives in the root layout) the moment the action returns.
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await updateFulfillment(prev, formData)
    if (result?.ok) toast.success(result.message ?? 'Saved.')
    return result
  }, null)
  const fields = state && !state.ok ? state.fields : undefined

  if (current === 'shipped') {
    return (
      <form action={action} className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <input type="hidden" name="itemId" value={itemId} />
        <input type="hidden" name="status" value="delivered" />
        <p className="flex-1 text-sm text-muted">Has the buyer received it?</p>
        <SubmitButton size="sm" variant="dark" pendingText="Saving…">
          Mark delivered
        </SubmitButton>
        <div className="w-full">
          <FormMessage state={state && !state.ok ? state : null} />
        </div>
      </form>
    )
  }

  return (
    <form action={action} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_1fr_auto]">
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="status" value="shipped" />
      <Select name="courier" defaultValue="" aria-label="Courier" aria-invalid={fields?.courier ? true : undefined} required className="h-10">
        <option value="" disabled>
          Courier…
        </option>
        {COURIERS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
      <Input name="tracking" placeholder="Tracking / consignment no." aria-label="Tracking number" className="h-10" maxLength={80} />
      <SubmitButton size="sm" className="h-10" pendingText="Saving…">
        Mark shipped
      </SubmitButton>
      {state && (
        <div className="sm:col-span-3">
          <FormMessage state={state && !state.ok ? state : null} />
        </div>
      )}
    </form>
  )
}
