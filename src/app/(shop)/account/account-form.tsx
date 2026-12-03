'use client'

import { useActionState } from 'react'
import { Field, FormMessage, Input, SubmitButton } from '@/components/ui/form'
import { updateAccount } from '@/lib/actions/account'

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
