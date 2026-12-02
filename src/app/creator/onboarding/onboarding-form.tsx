'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { Field, FormMessage, Input, SubmitButton, Textarea } from '@/components/ui/form'
import { createShop } from '@/lib/actions/creator'
import { siteUrl } from '@/lib/env'
import { normalizeUsername } from '@/lib/validation'

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const [state, action] = useActionState(createShop, null)
  const [shopName, setShopName] = useState('')
  const [username, setUsername] = useState('')
  const [touched, setTouched] = useState(false)
  const fields = state && !state.ok ? state.fields : undefined
  const host = siteUrl().replace(/^https?:\/\//, '')

  return (
    <form action={action} className="card space-y-5 p-6" noValidate>
      <FormMessage state={state} />
      <Field label="Shop name" name="shopName" error={fields?.shopName}>
        <Input
          name="shopName"
          value={shopName}
          placeholder={defaultName ? `${defaultName.split(' ')[0]}'s Studio` : 'e.g. Nakshi Ghor'}
          onChange={(e) => {
            setShopName(e.target.value)
            if (!touched) setUsername(normalizeUsername(e.target.value))
          }}
          maxLength={80}
          required
          autoFocus
        />
      </Field>
      <Field
        label="Shop username"
        name="username"
        error={fields?.username}
        hint={`${host}/shop/${username || 'your-name'} — lowercase letters, numbers and hyphens.`}
      >
        <Input
          name="username"
          value={username}
          onChange={(e) => {
            setTouched(true)
            setUsername(normalizeUsername(e.target.value))
          }}
          maxLength={30}
          required
          autoCapitalize="none"
          spellCheck={false}
        />
      </Field>
      <Field label="Location" name="location" optional error={fields?.location}>
        <Input name="location" placeholder="e.g. Mirpur, Dhaka" maxLength={120} />
      </Field>
      <Field label="Your story" name="bio" optional error={fields?.bio} hint="What do you make, and how did you start? Buyers love the person behind the craft.">
        <Textarea name="bio" rows={5} maxLength={1000} />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="agree" className="mt-1 size-4 accent-[var(--color-accent)]" required />
        <span>
          I make what I sell, and I agree to the{' '}
          <Link href="/seller-terms" target="_blank" className="text-accent underline">
            seller agreement
          </Link>
          .
          {fields?.agree && <span className="block text-danger">{fields.agree}</span>}
        </span>
      </label>
      <SubmitButton className="w-full" pendingText="Creating your shop…">
        Create my shop
      </SubmitButton>
    </form>
  )
}
