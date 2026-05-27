'use client'

import type { FormEvent } from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '../../../components/ui/button'
import { isValidCreatorUsername, normalizeCreatorUsername } from '../../../lib/creator'

export default function CreatorOnboardingPage() {
  const router = useRouter()
  const [shopName, setShopName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [location, setLocation] = useState('')
  const [bKashNumber, setBKashNumber] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const normalizedUsername = normalizeCreatorUsername(username)
  const usernameIsValid = isValidCreatorUsername(normalizedUsername)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!shopName.trim()) {
      setError('Shop name is required.')
      return
    }

    if (!usernameIsValid) {
      setError('Username must be 3-30 characters and use only letters, numbers, and dashes.')
      return
    }

    setLoading(true)

    try {
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not continue to the dashboard.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full gap-8 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[0_24px_90px_-40px_rgba(120,90,60,0.35)] lg:grid-cols-[1.1fr_0.9fr]">
        <aside className="relative isolate overflow-hidden bg-gradient-to-br from-ink via-umber to-terracotta p-8 text-cream sm:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_40%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.08),transparent_30%)]" />
          <div className="relative flex h-full flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-cream/70">Creator onboarding</p>
              <h1 className="max-w-md text-3xl font-display font-semibold leading-tight sm:text-4xl">
                Set up the shop identity customers will remember.
              </h1>
              <p className="max-w-md text-sm leading-6 text-cream/85 sm:text-base">
                Claim your public storefront, add your payout details, and move into the creator dashboard once your profile is ready.
              </p>
            </div>

            <div className="grid gap-3 text-sm text-cream/90 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <p className="font-medium text-cream">Public shop name</p>
                <p className="mt-1 text-cream/75">Make the storefront feel coherent from the first visit.</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <p className="font-medium text-cream">Payment details</p>
                <p className="mt-1 text-cream/75">Capture bKash and bank info for future payouts.</p>
              </div>
            </div>
          </div>
        </aside>

        <section className="p-8 sm:p-10">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Step 1 of 3</p>
            <h2 className="text-2xl font-display font-semibold text-ink">Create your creator profile</h2>
            <p className="text-sm text-stone">This information will power your dashboard, public shop, and payout setup.</p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={onSubmit}>
            <div className="space-y-2">
              <label htmlFor="shopName" className="text-sm font-medium text-ink">
                Shop name
              </label>
              <input
                id="shopName"
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                value={shopName}
                onChange={(event) => setShopName(event.target.value)}
                placeholder="Studio name or brand"
                autoComplete="organization"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium text-ink">
                Username
              </label>
              <input
                id="username"
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                value={username}
                onChange={(event) => setUsername(normalizeCreatorUsername(event.target.value))}
                placeholder="your-shop-name"
                autoComplete="username"
                aria-invalid={Boolean(username) && !usernameIsValid}
                required
              />
              <p className="text-xs text-stone">Use only letters, numbers, and dashes. This becomes your public shop slug.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="bio" className="text-sm font-medium text-ink">
                Bio
              </label>
              <textarea
                id="bio"
                className="min-h-28 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell buyers what you make and how you work."
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="location" className="text-sm font-medium text-ink">
                Location
              </label>
              <input
                id="location"
                className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City, country"
                autoComplete="address-level2"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="bKashNumber" className="text-sm font-medium text-ink">
                  bKash number
                </label>
                <input
                  id="bKashNumber"
                  className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                  value={bKashNumber}
                  onChange={(event) => setBKashNumber(event.target.value)}
                  placeholder="01XXXXXXXXX"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="bankAccount" className="text-sm font-medium text-ink">
                  Bank account
                </label>
                <input
                  id="bankAccount"
                  className="h-11 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm text-ink outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                  value={bankAccount}
                  onChange={(event) => setBankAccount(event.target.value)}
                  placeholder="Account number or IBAN"
                  autoComplete="off"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
              {loading ? 'Saving profile...' : 'Continue to dashboard'}
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}