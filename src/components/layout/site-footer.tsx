import { isOnlinePaymentEnabled } from '@/lib/sslcommerz'
import Link from 'next/link'
import { getT } from '@/lib/i18n/server'
import { CATEGORIES, site } from '@/lib/site'
import { Logo } from './logo'

export async function SiteFooter() {
  const t = await getT()
  return (
    <footer className="mt-24 bg-ink text-cream/70 print:hidden">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="text-cream" />
          <p className="mt-3 max-w-xs text-sm leading-6">{t('footer.about')}</p>
        </div>
        <FooterCol title={t('footer.shop')}>
          <FooterLink href="/products">{t('footer.allProducts')}</FooterLink>
          {CATEGORIES.map((c) => (
            <FooterLink key={c.slug} href={`/products?category=${c.slug}`}>
              {t(`category.${c.slug}`)}
            </FooterLink>
          ))}
        </FooterCol>
        <FooterCol title={t('footer.creators')}>
          <FooterLink href="/sell">{t('nav.sell')}</FooterLink>
          <FooterLink href="/seller-terms">{t('footer.sellerAgreement')}</FooterLink>
          <FooterLink href="/creator">{t('nav.creatorDashboard')}</FooterLink>
        </FooterCol>
        <FooterCol title={t('footer.help')}>
          <FooterLink href="/about">{t('footer.aboutContact')}</FooterLink>
          <FooterLink href="/refunds">{t('footer.returns')}</FooterLink>
          <FooterLink href="/terms">{t('footer.terms')}</FooterLink>
          <FooterLink href="/privacy">{t('footer.privacy')}</FooterLink>
        </FooterCol>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-cream/65 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. {t('footer.madeIn')}
          </p>
          <p>{t(isOnlinePaymentEnabled() ? 'footer.payments' : 'footer.paymentsCod')}</p>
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
