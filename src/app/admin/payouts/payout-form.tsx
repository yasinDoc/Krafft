'use client'

import { useActionState } from 'react'
import { FormMessage, Input, Select, SubmitButton } from '@/components/ui/form'
import { recordPayout } from '@/lib/actions/admin'

export function PayoutForm({ creatorId, available, method }: { creatorId: string; available: number; method: string }) {
  const [state, action] = useActionState(recordPayout, null)
  return (
    <form action={action} className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-4">
      <input type="hidden" name="creatorId" value={creatorId} />
      <Input name="amount" type="number" step="0.01" min="1" max={available} defaultValue={available} aria-label="Amount" className="h-10" />
      <Select name="method" defaultValue={method} aria-label="Method" className="h-10">
        <option value="bkash">bKash</option>
        <option value="nagad">Nagad</option>
        <option value="bank_transfer">Bank transfer</option>
      </Select>
      <Input name="reference" placeholder="Transaction ID" aria-label="Transaction ID" className="col-span-2 h-10" required />
      <div className="col-span-2">
        <FormMessage state={state} />
      </div>
      <SubmitButton size="sm" variant="dark" className="col-span-2" pendingText="Recording…">
        Record payout
      </SubmitButton>
    </form>
  )
}
