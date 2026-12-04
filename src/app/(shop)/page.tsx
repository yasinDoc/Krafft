import Link from 'next/link'
import { ArrowRight, BadgeCheck, HandHeart, ShieldCheck, Truck } from 'lucide-react'
import { ProductGrid } from '@/components/products/product-card'
import { EmptyState } from '@/components/ui/misc'
import { listProducts } from '@/lib/queries/catalog'
import { CATEGORIES } from '@/lib/site'

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const [{ products }, sp] = await Promise.all([listProducts({ limit: 8 }), searchParams])

  return (
    <>
      {sp.account === 'deleted' && (
        <p role="status" className="bg-sage-soft px-4 py-3 text-center text-sm text-sage">
          Your account has been deleted. Thank you for being part of Krafft.
        </p>
      )}
      <section className="relative overflow-hidden bg-ink text-cream">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_90%_20%,rgb(200_168_130/0.2),transparent_60%),radial-gradient(ellipse_60%_80%_at_10%_80%,rgb(196_84_43/0.16),transparent_55%)]"
        />
        <div className="container-page relative py-20 sm:py-28">
          <p className="eyebrow text-warm">Handmade in Bangladesh</p>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.05] font-bold sm:text-7xl">
            Find something <em className="text-accent not-italic">no one else</em> has.
          </h1>
          <p className="mt-6 max-w-xl text-lg font-light text-cream/70">
            Kantha quilts, natural skincare, jewellery and home pieces — each one made by an independent creator you can
            meet.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 font-medium text-white hover:bg-accent-dark"
            >
              Shop the collection <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-12 items-center rounded-full border border-cream/25 px-7 font-medium text-cream hover:bg-cream/10"
            >
              Sell your craft
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <ul className="container-page grid grid-cols-2 gap-6 py-6 text-sm md:grid-cols-4">
          {[
            { icon: BadgeCheck, text: 'Every creator verified' },
            { icon: ShieldCheck, text: 'Secure payment or cash on delivery' },
            { icon: Truck, text: 'Delivery across Bangladesh' },
            { icon: HandHeart, text: 'Most of every sale goes to the maker' },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-ink-soft">
              <Icon className="size-5 shrink-0 text-accent" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page py-16">
        <h2 className="text-3xl font-semibold">Shop by category</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.slug}
              href={`/products?category=${c.slug}`}
              className={`group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-2xl p-6 ${
                ['bg-[#efe3d4]', 'bg-[#e4ebe0]', 'bg-[#f3e1d6]'][i]
              }`}
            >
              <h3 className="text-3xl font-semibold">{c.label}</h3>
              <p className="mt-1 text-sm text-ink-soft">{c.blurb}</p>
              <ArrowRight
                className="absolute top-6 right-6 size-5 text-ink transition group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page pb-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-2">Just in</p>
            <h2 className="text-3xl font-semibold">New from our creators</h2>
          </div>
          <Link href="/products" className="hidden text-sm font-medium text-accent hover:underline sm:block">
            View all
          </Link>
        </div>
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <EmptyState
            title="Our first creators are setting up shop"
            description="We're hand-picking makers for launch. Are you one of them?"
            action={{ href: '/sell', label: 'Apply to sell' }}
          />
        )}
      </section>

      <section className="container-page mt-16">
        <div className="grid items-center gap-8 rounded-3xl bg-paper p-8 sm:p-12 md:grid-cols-2">
          <div>
            <p className="eyebrow mb-3">For creators</p>
            <h2 className="text-4xl leading-tight font-semibold">Your craft deserves a real storefront.</h2>
          </div>
          <div>
            <ul className="space-y-2 text-ink-soft">
              <li>Free to join — no listing fees, ever</li>
              <li>We handle payments, so you get paid on time</li>
              <li>Track orders and earnings in one place</li>
            </ul>
            <Link
              href="/sell"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-medium text-cream hover:bg-ink-soft"
            >
              Open your shop <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
