import Link from 'next/link'
import { CATEGORIES, site } from '@/lib/site'
import { Logo } from './logo'

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-cream/70 print:hidden">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="text-cream" />
          <p className="mt-3 max-w-xs text-sm leading-6">{site.description}</p>
        </div>
        <FooterCol title="Shop">
          <FooterLink href="/products">All products</FooterLink>
          {CATEGORIES.map((c) => (
            <FooterLink key={c.slug} href={`/products?category=${c.slug}`}>
              {c.label}
            </FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Creators">
          <FooterLink href="/sell">Sell on Krafft</FooterLink>
          <FooterLink href="/seller-terms">Seller agreement</FooterLink>
          <FooterLink href="/creator">Creator dashboard</FooterLink>
        </FooterCol>
        <FooterCol title="Help">
          <FooterLink href="/about">About &amp; contact</FooterLink>
          <FooterLink href="/refunds">Returns &amp; refunds</FooterLink>
          <FooterLink href="/terms">Terms of service</FooterLink>
          <FooterLink href="/privacy">Privacy policy</FooterLink>
        </FooterCol>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-cream/65 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. Made in {site.address}.
          </p>
          <p>Payments secured by SSLCommerz · bKash · Nagad · Cards · Cash on delivery</p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-sans text-xs font-semibold tracking-[0.16em] text-warm uppercase">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">{children}</ul>
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="hover:text-cream">
        {children}
      </Link>
    </li>
  )
}
