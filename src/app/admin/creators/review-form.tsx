'use client'

import { useActionState } from 'react'
import { toast } from 'sonner'
import { Field, FormMessage, Input, Select, SubmitButton } from '@/components/ui/form'
import { reviewCreator } from '@/lib/actions/admin'
import type { ActionState } from '@/lib/errors'

export function CreatorReviewForm({
  creatorId,
  status,
  commissionRate,
  note,
}: {
  creatorId: string
  status: string
  commissionRate: number
  note: string | null
}) {
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    // The row leaves its list on success, so confirm with a toast before it unmounts.
    const result = await reviewCreator(prev, formData)
    if (result?.ok) toast.success(result.message ?? 'Saved.')
    return result
  }, null)
  return (
    <form action={action} className="space-y-3 rounded-xl bg-paper p-4">
      <input type="hidden" name="creatorId" value={creatorId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status" name={`status-${creatorId}`}>
          <Select name="status" defaultValue={status} className="h-10">
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </Select>
        </Field>
        <Field label="Commission %" name={`commission-${creatorId}`}>
          <Input name="commissionRate" type="number" min={0} max={50} step="0.5" defaultValue={Math.round(commissionRate * 10000) / 100} className="h-10" />
        </Field>
      </div>
      <Field label="Note to creator" name={`note-${creatorId}`} optional>
        <Input name="note" defaultValue={note ?? ''} placeholder="Shown on rejection/suspension" className="h-10" />
      </Field>
      <FormMessage state={state && !state.ok ? state : null} />
      <SubmitButton size="sm" variant="dark" pendingText="Saving…">
        Save
      </SubmitButton>
    </form>
  )
}
