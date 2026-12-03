'use client'

import Image from 'next/image'
import { useActionState, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { uploadOne } from '@/components/creator/image-uploader'
import { Field, FormMessage, Input, Select, SubmitButton, Textarea } from '@/components/ui/form'
import { savePayoutDetails, updateShop } from '@/lib/actions/creator'
import type { Tables } from '@/types/database'

export function ShopForm({ creator }: { creator: Tables<'creator_profiles'> }) {
  const [state, action] = useActionState(updateShop, null)
  const [avatar, setAvatar] = useState(creator.avatar_url)
  const [banner, setBanner] = useState(creator.banner_url)
  const fields = state && !state.ok ? state.fields : undefined

  return (
    <form action={action} className="card space-y-5 p-6" noValidate>
      <h2 className="text-xl font-semibold">Shop profile</h2>
      <FormMessage state={state} />
      <input type="hidden" name="avatarUrl" value={avatar ?? ''} />
      <input type="hidden" name="bannerUrl" value={banner ?? ''} />
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <PhotoPicker label="Shop photo" value={avatar} onChange={setAvatar} className="size-24 rounded-full" />
        <PhotoPicker label="Banner" value={banner} onChange={setBanner} className="h-24 w-full rounded-xl" />
      </div>
      <Field label="Shop name" name="shopName" error={fields?.shopName}>
        <Input name="shopName" defaultValue={creator.shop_name} maxLength={80} required />
      </Field>
      <Field label="Username" name="username" hint="Usernames can't be changed. Contact support if you need to.">
        <Input name="username" value={creator.username} disabled readOnly />
      </Field>
      <Field label="Location" name="location" optional error={fields?.location}>
        <Input name="location" defaultValue={creator.location ?? ''} maxLength={120} />
      </Field>
      <Field label="Your story" name="bio" optional error={fields?.bio}>
        <Textarea name="bio" defaultValue={creator.bio ?? ''} rows={5} maxLength={1000} />
      </Field>
      <SubmitButton pendingText="Saving…">Save shop</SubmitButton>
    </form>
  )
}

function PhotoPicker({
  label,
  value,
  onChange,
  className,
}: {
  label: string
  value: string | null
  onChange: (url: string | null) => void
  className: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`relative flex items-center justify-center overflow-hidden border border-dashed border-line bg-paper text-xs text-muted hover:border-accent ${className}`}
        aria-label={`Change ${label.toLowerCase()}`}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin" />
        ) : value ? (
          <Image src={value} alt="" fill sizes="400px" className="object-cover" />
        ) : (
          'Upload'
        )}
      </button>
      {value && (
        <button type="button" onClick={() => onChange(null)} className="mt-1 text-xs text-muted hover:text-danger">
          Remove
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          if (file.size > 8 * 1024 * 1024) return toast.error('Image must be under 8 MB.')
          setBusy(true)
          try {
            onChange(await uploadOne(file, 'shops'))
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Upload failed.')
          } finally {
            setBusy(false)
          }
        }}
      />
    </div>
  )
}

export function PayoutForm({ details }: { details: Tables<'creator_payout_details'> | null }) {
  const [state, action] = useActionState(savePayoutDetails, null)
  const [method, setMethod] = useState(details?.method ?? 'bkash')
  const fields = state && !state.ok ? state.fields : undefined
  return (
    <form id="payouts" action={action} className="card mt-6 scroll-mt-24 space-y-5 p-6" noValidate>
      <div>
        <h2 className="text-xl font-semibold">Payout details</h2>
        <p className="text-sm text-muted">Private — only you and the Krafft finance team can see this.</p>
      </div>
      <FormMessage state={state} />
      <Field label="Method" name="method" error={fields?.method}>
        <Select name="method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
          <option value="bkash">bKash (personal)</option>
          <option value="nagad">Nagad (personal)</option>
          <option value="bank_transfer">Bank transfer</option>
        </Select>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Account holder name" name="accountName" error={fields?.accountName}>
          <Input name="accountName" defaultValue={details?.account_name ?? ''} required />
        </Field>
        <Field label={method === 'bank_transfer' ? 'Account number' : 'Wallet number'} name="accountNumber" error={fields?.accountNumber}>
          <Input name="accountNumber" inputMode="numeric" defaultValue={details?.account_number ?? ''} required />
        </Field>
      </div>
      {method === 'bank_transfer' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Bank" name="bankName" error={fields?.bankName}>
            <Input name="bankName" defaultValue={details?.bank_name ?? ''} required />
          </Field>
          <Field label="Branch" name="branchName" optional error={fields?.branchName}>
            <Input name="branchName" defaultValue={details?.branch_name ?? ''} />
          </Field>
        </div>
      )}
      <SubmitButton pendingText="Saving…">Save payout details</SubmitButton>
    </form>
  )
}
