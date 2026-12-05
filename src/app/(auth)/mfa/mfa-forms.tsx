'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage, Input } from '@/components/ui/form'
import type { ActionState } from '@/lib/errors'
import { createClient } from '@/lib/supabase/client'

const CODE = /^\d{6}$/

function CodeForm({
  onSubmit,
  submitLabel,
  autoFocus = true,
}: {
  onSubmit: (code: string) => Promise<ActionState>
  submitLabel: string
  autoFocus?: boolean
}) {
  const [state, setState] = useState<ActionState>(null)
  const [pending, start] = useTransition()
  return (
    <form
      method="post"
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const code = String(new FormData(e.currentTarget).get('code') ?? '').replace(/\s/g, '')
        if (!CODE.test(code)) {
          setState({ ok: false, error: 'Enter the 6-digit code from your authenticator app.' })
          return
        }
        start(async () => setState(await onSubmit(code)))
      }}
    >
      <FormMessage state={state} />
      <Field label="6-digit code" name="code">
        <Input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={7}
          autoFocus={autoFocus}
          className="max-w-40 text-center font-mono text-lg tracking-[0.3em]"
        />
      </Field>
      <Button type="submit" className="w-full" disabled={pending} aria-busy={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {submitLabel}
      </Button>
    </form>
  )
}

/** First-time setup: enrol an authenticator app, then confirm with a code. */
export function MfaSetup({ next }: { next: string }) {
  const router = useRouter()
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const supabase = createClient()
    ;(async () => {
      // Clear abandoned, never-verified attempts so enrolment doesn't fail.
      const { data: list } = await supabase.auth.mfa.listFactors()
      for (const f of list?.all ?? []) {
        if (f.factor_type === 'totp' && f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id })
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Krafft admin ${new Date().toISOString().slice(0, 16)}`,
      })
      if (error || !data) setError(error?.message ?? 'Could not start setup. Please refresh.')
      else setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    })()
  }, [])

  if (error) return <FormMessage state={{ ok: false, error }} />
  if (!factor) return <Loader2 className="mx-auto size-6 animate-spin text-muted" aria-label="Preparing" />

  return (
    <div className="space-y-6">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-soft">
        <li>Open an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, 1Password…).</li>
        <li>Scan this QR code, or type the setup key.</li>
        <li>Enter the 6-digit code it shows.</li>
      </ol>
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white p-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- data: SVG from Supabase */}
        <img src={factor.qr} alt="QR code for your authenticator app" width={180} height={180} />
        <p className="text-xs text-muted">Setup key</p>
        <code data-testid="totp-secret" className="rounded bg-paper px-2 py-1 font-mono text-sm break-all select-all">
          {factor.secret}
        </code>
      </div>
      <CodeForm
        autoFocus={false}
        submitLabel="Turn on two-factor sign-in"
        onSubmit={async (code) => {
          const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: factor.id, code })
          if (error) return { ok: false, error: 'That code didn’t match. Check the time on your phone and try the newest code.' }
          router.replace(next)
          router.refresh()
          return null
        }}
      />
    </div>
  )
}

/** Each new session: enter the current code. */
export function MfaVerify({ next }: { next: string }) {
  const router = useRouter()
  return (
    <CodeForm
      submitLabel="Verify"
      onSubmit={async (code) => {
        const supabase = createClient()
        const { data } = await supabase.auth.mfa.listFactors()
        const factor = data?.totp.find((f) => f.status === 'verified')
        if (!factor) return { ok: false, error: 'No authenticator app is set up for this account.' }
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code })
        if (error) {
          return {
            ok: false,
            error: error.status === 429 ? 'Too many attempts. Please wait a minute.' : 'That code didn’t match. Try the newest code.',
          }
        }
        router.replace(next)
        router.refresh()
        return null
      }}
    />
  )
}
