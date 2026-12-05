'use client'

import { useActionState, useState, useTransition } from 'react'
import { Check, Copy, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, FormMessage, Input, SubmitButton } from '@/components/ui/form'
import { connectCourierAccount, disconnectCourierAccount } from '@/lib/actions/courier'
import type { ActionState } from '@/lib/errors'
import { formatDate } from '@/lib/format'
import type { CourierId } from '@/types/database'

export type ConnectedCourier = {
  courier: CourierId
  label: string
  connected_at: string
  webhook_secret: string
}

const NAMES: Record<CourierId, string> = { steadfast: 'Steadfast', pathao: 'Pathao' }

export function CourierAccounts({
  accounts,
  enabled,
  siteUrl,
}: {
  accounts: ConnectedCourier[]
  enabled: boolean
  siteUrl: string
}) {
  return (
    <section id="couriers" className="card mt-6 scroll-mt-24 space-y-5 p-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Truck className="size-5" aria-hidden /> Courier accounts
        </h2>
        <p className="text-sm text-muted">
          Connect your own Steadfast or Pathao merchant account to book parcels from your Orders page in one click. The
          courier collects the cash and pays you, as it does today. Your login is encrypted and never shown again.
        </p>
      </div>
      {!enabled ? (
        <p className="rounded-xl bg-paper px-4 py-3 text-sm text-muted">Courier booking isn&apos;t switched on yet.</p>
      ) : (
        <div className="divide-y divide-line">
          {(['steadfast', 'pathao'] as const).map((courier) => (
            <CourierRow
              key={courier}
              courier={courier}
              account={accounts.find((a) => a.courier === courier) ?? null}
              webhookUrl={`${siteUrl}/api/couriers/${courier}/webhook`}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function CourierRow({ courier, account, webhookUrl }: { courier: CourierId; account: ConnectedCourier | null; webhookUrl: string }) {
  const [editing, setEditing] = useState(false)
  const [pending, start] = useTransition()

  return (
    <div className="space-y-4 py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">{NAMES[courier]}</p>
          <p className="text-sm text-muted">
            {account ? (
              <>
                <span className="text-sage">Connected</span> · {account.label} · since {formatDate(account.connected_at)}
              </>
            ) : (
              'Not connected'
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={account ? 'outline' : 'dark'} onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            {editing ? 'Close' : account ? 'Update login' : 'Connect'}
          </Button>
          {account && (
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                if (!confirm(`Disconnect ${NAMES[courier]}? Parcels already booked stop updating automatically.`)) return
                start(async () => {
                  const res = await disconnectCourierAccount(courier)
                  if (res?.ok) toast.success(res.message ?? 'Disconnected.')
                  else if (res) toast.error(res.error)
                })
              }}
            >
              Disconnect
            </Button>
          )}
        </div>
      </div>

      {editing && <ConnectForm courier={courier} onDone={() => setEditing(false)} />}

      {account && (
        <details className="rounded-xl bg-paper px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Automatic delivery updates (recommended)</summary>
          <p className="mt-2 text-muted">
            {courier === 'steadfast'
              ? 'In the Steadfast merchant panel, open the Webhook settings and paste this callback URL, with the secret below as the auth token (Bearer).'
              : 'In the Pathao merchant panel, open Developer API → Webhook, paste this URL and use the secret below as the webhook secret.'}{' '}
            Without it, Krafft still checks your parcels once a day, and you can check one any time from Orders.
          </p>
          <CopyField label="Callback URL" value={webhookUrl} />
          <CopyField label="Webhook secret" value={account.webhook_secret} secret />
        </details>
      )}
    </div>
  )
}

function ConnectForm({ courier, onDone }: { courier: CourierId; onDone: () => void }) {
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await connectCourierAccount(prev, formData)
    if (result?.ok) {
      toast.success(result.message ?? 'Connected.')
      onDone()
    }
    return result
  }, null)
  const fields = state && !state.ok ? state.fields : undefined
  const secret = { type: 'password', autoComplete: 'off', spellCheck: false } as const

  return (
    <form action={action} className="space-y-4 rounded-xl border border-line p-4" noValidate>
      <input type="hidden" name="courier" value={courier} />
      <FormMessage state={state && !state.ok ? state : null} />
      {courier === 'steadfast' ? (
        <>
          <p className="text-sm text-muted">Find these in the Steadfast merchant panel under API.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="API key" name="apiKey" error={fields?.apiKey}>
              <Input name="apiKey" {...secret} required />
            </Field>
            <Field label="Secret key" name="secretKey" error={fields?.secretKey}>
              <Input name="secretKey" {...secret} required />
            </Field>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">
            Find these in the Pathao merchant panel under Developer API. The store ID is shown next to your store name.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client ID" name="clientId" error={fields?.clientId}>
              <Input name="clientId" autoComplete="off" spellCheck={false} required />
            </Field>
            <Field label="Client secret" name="clientSecret" error={fields?.clientSecret}>
              <Input name="clientSecret" {...secret} required />
            </Field>
            <Field label="Pathao login email" name="username" error={fields?.username}>
              <Input name="username" type="email" autoComplete="off" required />
            </Field>
            <Field label="Pathao login password" name="password" error={fields?.password}>
              <Input name="password" {...secret} required />
            </Field>
            <Field label="Store ID" name="storeId" error={fields?.storeId}>
              <Input name="storeId" inputMode="numeric" autoComplete="off" required />
            </Field>
          </div>
        </>
      )}
      <SubmitButton size="sm" pendingText="Checking with the courier…">
        Save and check
      </SubmitButton>
    </form>
  )
}

function CopyField({ label, value, secret = false }: { label: string; value: string; secret?: boolean }) {
  const [shown, setShown] = useState(!secret)
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-3">
      <p className="text-xs font-medium tracking-wider text-muted uppercase">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-line bg-white px-3 py-2 font-mono text-xs">
          {shown ? value : '•'.repeat(24)}
        </code>
        {secret && (
          <Button size="sm" variant="ghost" onClick={() => setShown((v) => !v)}>
            {shown ? 'Hide' : 'Show'}
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch {
              toast.error('Couldn’t copy. Select the text and copy it instead.')
              setShown(true)
            }
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </div>
    </div>
  )
}
