"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, BarChart3, Package, ShoppingBag, Sparkles } from 'lucide-react'
import { Button } from '../../../components/ui/button'
import { supabase } from '../../../lib/supabase'
import { loadCreatorDashboard } from '../../../lib/creator-dashboard'

const quickLinks = [
  { title: 'Upload product', href: '/creator/products/new', description: 'Add a new listing, set stock, and publish it.' },
  { title: 'View orders', href: '/creator/orders', description: 'Track what sold and what still needs packing.' },
  { title: 'Check earnings', href: '/creator/dashboard#earnings', description: 'Review your payout total and platform fee.' },
]

type DashboardState = {
  loading: boolean
  error: string | null
  shopName: string
  totalProducts: number
  ordersThisMonth: number
  earnings: number
  storeViews: number
  nextPayout: number
  activeCount: number
  draftCount: number
  soldOutCount: number
}

function formatTk(value: number) {
  return `Tk ${new Intl.NumberFormat('en-BD').format(value)}`
}

export default function CreatorDashboardPage() {
  const [state, setState] = useState<DashboardState>({
    loading: true,
    error: null,
    shopName: 'Your shop',
    totalProducts: 0,
    ordersThisMonth: 0,
    earnings: 0,
    storeViews: 0,
    nextPayout: 0,
    activeCount: 0,
    draftCount: 0,
    soldOutCount: 0,
  })

  useEffect(() => {
    let active = true

    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) {
        return
      }

      if (!user) {
        setState((current) => ({ ...current, loading: false, error: 'Sign in to view your creator dashboard.' }))
        return
      }

      try {
        const data = await loadCreatorDashboard(user.id)

        if (!active) {
          return
        }

        setState({
          loading: false,
          error: null,
          shopName: data.shopName,
          totalProducts: data.totalProducts,
          ordersThisMonth: data.ordersThisMonth,
          earnings: data.earnings,
          storeViews: data.storeViews,
          nextPayout: data.nextPayout,
          activeCount: data.activeCount,
          draftCount: data.draftCount,
          soldOutCount: data.soldOutCount,
        })
      } catch (err) {
        if (!active) {
          return
        }

        setState((current) => ({
          ...current,
          loading: false,
          error: err instanceof Error ? err.message : 'Could not load dashboard data.',
        }))
      }
    }

    void loadData()

    return () => {
      active = false
    }
  }, [])

  const stats = [
    { label: 'Total products', value: String(state.totalProducts), detail: `${state.activeCount} active listings`, icon: Package },
    { label: 'Orders this month', value: String(state.ordersThisMonth), detail: `${state.draftCount} drafts in progress`, icon: ShoppingBag },
    { label: 'Earnings', value: formatTk(state.earnings), detail: `Next payout ${formatTk(state.nextPayout)}`, icon: BarChart3 },
    { label: 'Store views', value: Intl.NumberFormat('en-BD').format(state.storeViews), detail: `${state.soldOutCount} sold out items`, icon: Sparkles },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="overflow-hidden rounded-[2rem] border border-stone-200 bg-white shadow-[0_28px_100px_-48px_rgba(120,90,60,0.38)]">
        <div className="relative isolate overflow-hidden bg-gradient-to-br from-ink via-umber to-terracotta px-6 py-8 text-cream sm:px-10 sm:py-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.1),transparent_28%)]" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-cream/70">Creator dashboard</p>
              <h1 className="max-w-2xl text-3xl font-display font-semibold leading-tight sm:text-4xl lg:text-5xl">
                Run your shop from one focused, high-signal command center.
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-cream/85 sm:text-base">
                Keep an eye on product volume, monthly orders, and earnings while moving quickly to the next action that matters.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:w-[28rem] lg:grid-cols-1">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-cream/65">Shop</p>
                <p className="mt-1 text-lg font-semibold text-cream">{state.shopName}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-cream/65">Status</p>
                <p className="mt-1 text-lg font-semibold text-cream">{state.totalProducts > 0 ? 'Live and ready' : 'Set up your first listing'}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-cream/65">Next payout</p>
                <p className="mt-1 text-lg font-semibold text-cream">{formatTk(state.nextPayout)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8 px-6 py-8 sm:px-10 sm:py-10">
          {state.loading ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-sm text-stone">Loading your dashboard…</div>
          ) : state.error ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{state.error}</div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <article key={stat.label} className="rounded-3xl border border-stone-200 bg-stone-50/70 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-stone">{stat.label}</p>
                      <p className="mt-3 text-3xl font-semibold text-ink">{stat.value}</p>
                      <p className="mt-2 text-sm text-stone">{stat.detail}</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <section className="rounded-3xl border border-stone-200 bg-white p-6" id="earnings">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.2em] text-terracotta">Earnings summary</p>
                  <h2 className="mt-2 text-2xl font-display font-semibold text-ink">What you have earned so far</h2>
                </div>
                <Button type="button" variant="secondary">
                  View payout details
                </Button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-stone-50 p-4">
                  <p className="text-sm text-stone">Gross sales</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">{formatTk(state.earnings + state.nextPayout)}</p>
                </div>
                <div className="rounded-2xl bg-stone-50 p-4">
                  <p className="text-sm text-stone">Platform fee</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">{formatTk(state.nextPayout)}</p>
                </div>
                <div className="rounded-2xl bg-stone-50 p-4">
                  <p className="text-sm text-stone">Creator payout</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">{formatTk(state.earnings)}</p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 py-4 text-sm text-stone">
                Live totals are now pulled from Supabase. Next step: connect orders and payouts to detailed tables.
              </div>
            </section>

            <aside className="rounded-3xl border border-stone-200 bg-stone-50/80 p-6">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-terracotta">Quick links</p>
              <div className="mt-4 space-y-3">
                {quickLinks.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex items-start justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-4 py-4 transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <span>
                      <span className="block font-medium text-ink">{item.title}</span>
                      <span className="mt-1 block text-sm leading-6 text-stone">{item.description}</span>
                    </span>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-terracotta transition group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  )
}