'use client'

import { useActionState } from 'react'
import { toast } from 'sonner'
import { FormMessage, Input, Select, SubmitButton } from '@/components/ui/form'
import { recordPayout } from '@/lib/actions/admin'
import type { ActionState } from '@/lib/errors'

export function PayoutForm({
  kind,
  creatorId,
  max,
  method,
}: {
  kind: 'payout' | 'collection'
  creatorId: string
  max: number
  method: string
}) {
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    // The row leaves its list on success, so confirm with a toast before it unmounts.
    const result = await recordPayout(prev, formData)
    if (result?.ok) toast.success(result.message ?? 'Saved.')
    return result
  }, null)
  const amount = Math.round(max * 100) / 100
  return (
    <form action={action} className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-4">
      <input type="hidden" name="creatorId" value={creatorId} />
      <input type="hidden" name="kind" value={kind} />
      <Input name="amount" type="number" step="0.01" min="1" max={amount} defaultValue={amount} aria-label="Amount" className="h-10" />
      <Select name="method" defaultValue={method} aria-label="Method" className="h-10">
        <option value="bkash">bKash</option>
        <option value="nagad">Nagad</option>
        <option value="bank_transfer">Bank transfer</option>
      </Select>
      <Input name="reference" placeholder="Transaction ID" aria-label="Transaction ID" className="col-span-2 h-10" required />
      <div className="col-span-2">
        <FormMessage state={state && !state.ok ? state : null} />
      </div>
      <SubmitButton size="sm" variant="dark" className="col-span-2" pendingText="Recording…">
        {kind === 'payout' ? 'Record payout' : 'Record collection'}
      </SubmitButton>
    </form>
  )
}
