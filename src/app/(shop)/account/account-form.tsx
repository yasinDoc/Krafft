'use client'

import { useActionState, useState } from 'react'
import { Field, FormMessage, Input, SubmitButton } from '@/components/ui/form'
import { deleteAccount, updateAccount } from '@/lib/actions/account'

export function AccountForm({ defaults }: { defaults: { fullName: string; phone: string } }) {
  const [state, action] = useActionState(updateAccount, null)
  const fields = state && !state.ok ? state.fields : undefined
  return (
    <form action={action} className="card space-y-5 p-6" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="fullName" error={fields?.fullName}>
        <Input name="fullName" defaultValue={defaults.fullName} autoComplete="name" required />
      </Field>
      <Field label="Mobile number" name="phone" optional error={fields?.phone} hint="Used to pre-fill checkout.">
        <Input name="phone" type="tel" defaultValue={defaults.phone} placeholder="01XXXXXXXXX" autoComplete="tel" />
      </Field>
      <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
    </form>
  )
}

export function DeleteAccountForm({ isCreator }: { isCreator: boolean }) {
  const [state, action] = useActionState(deleteAccount, null)
  const [open, setOpen] = useState(false)
  const fields = state && !state.ok ? state.fields : undefined
  return (
    <section className="card mt-6 border-danger/20 p-6">
      <h2 className="font-sans font-medium text-danger">Delete account</h2>
      <p className="mt-1 text-sm text-muted">
        Removes your name, phone and email from Krafft and closes your login permanently. Unshipped cash-on-delivery
        orders are cancelled.{isCreator ? ' Your shop and listings are closed; you need to ship open orders and settle your balance first.' : ''}{' '}
        Past order records are kept for accounting, without your personal details.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-4 text-sm font-medium text-danger hover:underline">
          I want to delete my account
        </button>
      ) : (
        <form action={action} className="mt-4 space-y-3" noValidate>
          <FormMessage state={state} />
          <Field label="Type DELETE to confirm" name="confirm" error={fields?.confirm}>
            <Input name="confirm" autoComplete="off" className="max-w-xs" />
          </Field>
          <div className="flex gap-2">
            <SubmitButton variant="danger" pendingText="Deleting…">
              Permanently delete my account
            </SubmitButton>
            <button type="button" onClick={() => setOpen(false)} className="px-4 text-sm text-muted hover:text-ink">
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
