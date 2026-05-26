"use client"

import { useEffect, useState } from 'react'
import { loadCreatorEarnings } from '../../../lib/creator-dashboard'
import { supabase } from '../../../lib/supabase'

type ProductBreakdown = {
  product: string
  sold: number
  gross: string
  payout: string
}

type PayoutRow = { date: string; method: string; amount: string; status: string }

export default function CreatorEarningsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [productBreakdown, setProductBreakdown] = useState<ProductBreakdown[]>([])
  const [payouts, setPayouts] = useState<PayoutRow[]>([])

  useEffect(() => {
    let active = true

    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        setError('Sign in to view earnings.')
        setLoading(false)
        return
      }

      try {
        const data = await loadCreatorEarnings(user.id)
        if (!active) return
        setProductBreakdown(data.productBreakdown)
        setPayouts(data.payouts)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Could not load earnings.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="rounded-[2rem] border border-stone-200 bg-white p-6 shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)] sm:p-8">
        <div className="space-y-2 border-b border-stone-200 pb-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-terracotta">Earnings</p>
          <h1 className="text-3xl font-display font-semibold text-ink">Payout tracking</h1>
          <p className="max-w-2xl text-sm leading-6 text-stone">See weekly and monthly earnings, then inspect where each payout went.</p>
        </div>

        {loading ? (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-sm text-stone">Loading earnings…</div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {productBreakdown.slice(0, 3).map((item) => (
                <article key={item.product} className="rounded-3xl border border-stone-200 bg-stone-50/70 p-5">
                  <p className="text-sm text-stone">By product</p>
                  <p className="mt-3 text-3xl font-semibold text-ink">{item.gross}</p>
                  <p className="mt-2 text-sm text-stone">{item.sold} units sold • {item.payout} payout</p>
                </article>
              ))}
            </div>

            <div className="mt-8 rounded-3xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.2em] text-terracotta">By product</p>
                  <h2 className="mt-2 text-2xl font-display font-semibold text-ink">Where your earnings came from</h2>
                </div>
                <p className="text-sm text-stone">Updated from the latest order activity</p>
              </div>

              <div className="mt-5 grid gap-3">
                {productBreakdown.map((item) => (
                  <div key={item.product} className="grid gap-3 rounded-2xl bg-white px-4 py-4 sm:grid-cols-[1.3fr_0.4fr_0.6fr_0.6fr] sm:items-center">
                    <div>
                      <p className="font-medium text-ink">{item.product}</p>
                      <p className="text-sm text-stone">{item.sold} units sold</p>
                    </div>
                    <p className="text-sm text-stone sm:text-right">Gross</p>
                    <p className="text-sm font-medium text-ink sm:text-right">{item.gross}</p>
                    <p className="text-sm font-medium text-ink sm:text-right">{item.payout}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 rounded-3xl border border-stone-200 overflow-hidden">
              <div className="grid grid-cols-12 gap-4 bg-stone-50 px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-stone">
                <span className="col-span-3">Date</span>
                <span className="col-span-3">Method</span>
                <span className="col-span-3">Amount</span>
                <span className="col-span-3">Status</span>
              </div>

              <div className="divide-y divide-stone-200 bg-white">
                {payouts.map((payout) => (
                  <div key={`${payout.date}-${payout.amount}`} className="grid grid-cols-12 gap-4 px-4 py-4 text-sm text-ink">
                    <span className="col-span-3 text-stone">{payout.date}</span>
                    <span className="col-span-3 text-stone">{payout.method}</span>
                    <span className="col-span-3 font-medium">{payout.amount}</span>
                    <span className="col-span-3">
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-terracotta">
                        {payout.status}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
