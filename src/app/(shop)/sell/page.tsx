import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, BarChart3, Camera, HandCoins, ShieldCheck, Store, Truck } from 'lucide-react'
import { getViewer } from '@/lib/auth'
import { DEFAULT_COMMISSION_RATE } from '@/lib/pricing'

export const metadata: Metadata = {
  title: 'Sell on Krafft',
  description: 'Open a free storefront for your handmade fashion, beauty or craft work. Pay only when you sell.',
}

const commission = Math.round(DEFAULT_COMMISSION_RATE * 100)

export default async function SellPage() {
  const viewer = await getViewer()
  const cta = viewer?.creator
    ? { href: '/creator', label: 'Go to your dashboard' }
    : viewer
      ? { href: '/creator/onboarding', label: 'Open your shop' }
      : { href: '/signup?next=/creator/onboarding', label: 'Open your shop — it’s free' }

  return (
    <>
      <section className="bg-ink text-cream">
        <div className="container-page py-20 sm:py-28">
          <p className="eyebrow text-warm">For creators</p>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.05] font-bold sm:text-6xl">
            Your craft deserves a real storefront.
          </h1>
          <p className="mt-6 max-w-xl text-lg font-light text-cream/70">
            Stop losing customers in WhatsApp threads and Instagram DMs. List your work on Krafft, reach buyers who value
            handmade, and get paid on time.
          </p>
          <Link
            href={cta.href}
            className="mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 font-medium text-white hover:bg-accent-dark"
          >
            {cta.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="text-center text-4xl font-semibold">Simple, fair pricing</h2>
        <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-3">
          {[
            { big: '৳0', small: 'to join or list' },
            { big: `${commission}%`, small: 'only when you make a sale' },
            { big: '7 days', small: 'payout after delivery' },
          ].map((s) => (
            <div key={s.small} className="card relative overflow-hidden p-6 text-center">
              <div className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
              <p className="font-display text-4xl font-semibold">{s.big}</p>
              <p className="mt-1 text-sm text-muted">{s.small}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-4 max-w-xl text-center text-sm text-muted">
          Online payment fees are covered by Krafft. Payouts by bKash, Nagad or bank transfer.
        </p>
      </section>

      <section className="bg-paper py-20">
        <div className="container-page grid gap-6 md:grid-cols-3">
          {[
            { icon: Store, title: 'Your own shop page', text: 'A beautiful storefront at krafft/shop/your-name with your story and all your work.' },
            {
              icon: ShieldCheck,
              title: 'Simple payments',
              text: isOnlinePaymentEnabled()
                ? 'bKash, Nagad, cards and cash on delivery. Every taka is tracked in your dashboard.'
                : 'Buyers pay cash on delivery to your courier, and every taka is tracked in your dashboard.',
            },
            { icon: BarChart3, title: 'Orders & earnings', text: 'See every order, mark shipments, and track what you’ve earned in one dashboard.' },
            {
              icon: Truck,
              title: 'Ship your way',
              text: 'Book Steadfast or Pathao parcels in one click, or use any courier and add the tracking number.',
            },
            { icon: Camera, title: 'Look professional', text: 'Upload up to 8 photos per piece — we optimise them automatically for fast loading.' },
            { icon: HandCoins, title: 'Get discovered', text: 'Buyers come to Krafft looking for handmade. No ads or algorithms to fight.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <div className="mb-4 inline-flex rounded-xl bg-ink p-3 text-cream">
                <Icon className="size-5" aria-hidden />
              </div>
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="text-center text-4xl font-semibold">How it works</h2>
        <ol className="mx-auto mt-10 max-w-2xl space-y-6">
          {[
            ['Create your shop', 'Tell us your shop name and what you make. Takes two minutes.'],
            ['Add your pieces', 'Upload photos, set a price and stock. Save as drafts until you’re ready.'],
            ['Get verified', 'Our team reviews every new shop — usually within 2 working days — to keep Krafft genuinely handmade.'],
            ['Start selling', 'Once approved, your active listings go live. We email you for every order.'],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-white font-display text-xl font-semibold text-accent">
                {i + 1}
              </span>
              <div>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12 text-center">
          <Link
            href={cta.href}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 font-medium text-cream hover:bg-ink-soft"
          >
            {cta.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
          <p className="mt-3 text-sm text-muted">
            By joining you agree to the{' '}
            <Link href="/seller-terms" className="underline">
              seller agreement
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  )
}
