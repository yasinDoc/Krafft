import type { Metadata } from 'next'
import Link from 'next/link'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Terms of service' }

export default function TermsPage() {
  return (
    <>
      <h1 className="text-5xl font-semibold text-ink">Terms of service</h1>
      <p className="text-sm text-muted">Last updated: 3 December 2026</p>
      <p>
        These terms govern your use of {site.name} (&ldquo;Krafft&rdquo;, &ldquo;we&rdquo;), an online marketplace
        connecting independent creators (&ldquo;sellers&rdquo;) with buyers. By creating an account or placing an order
        you agree to them.
      </p>
      <h2>1. Krafft is a marketplace</h2>
      <p>
        Products are made and sold by independent sellers. Krafft provides the platform, takes payment on the
        seller&apos;s behalf, and supports buyers and sellers when something goes wrong. Each seller is responsible for
        the accuracy of their listings and for shipping their items.
      </p>
      <h2>2. Accounts</h2>
      <ul>
        <li>You must be at least 18, or use Krafft with a parent or guardian&apos;s permission.</li>
        <li>Keep your login details secure. You are responsible for activity on your account.</li>
        <li>We may suspend accounts that break these terms, commit fraud or abuse other users.</li>
      </ul>
      <h2>3. Orders and prices</h2>
      <ul>
        <li>Prices are in Bangladeshi Taka (BDT) and include any applicable VAT unless stated.</li>
        <li>An order is confirmed when online payment succeeds, or immediately for cash on delivery.</li>
        <li>Unpaid online orders are cancelled automatically after 30 minutes and the items released.</li>
        <li>
          Delivery charges are shown at checkout. Each shop ships separately. Sellers aim to dispatch within 2 working
          days; typical delivery is 1–3 days inside Dhaka and 3–5 days elsewhere.
        </li>
      </ul>
      <h2>4. Payments</h2>
      <p>
        Online payments are processed by SSLCommerz. Krafft never sees or stores your card or mobile-wallet PIN. For cash
        on delivery, pay the courier only after checking the parcel is addressed to you.
      </p>
      <h2>5. Cancellations, returns and refunds</h2>
      <p>
        See our <Link href="/refunds">Returns &amp; refunds policy</Link>.
      </p>
      <h2>6. Reviews and content</h2>
      <p>
        Reviews can be posted only by buyers who received the item. Do not post content that is unlawful, abusive,
        misleading or infringes someone else&apos;s rights. We may remove content that breaks these rules.
      </p>
      <h2>7. Prohibited items</h2>
      <p>
        Mass-produced items presented as handmade, counterfeit goods, unsafe cosmetics, and anything illegal in
        Bangladesh may not be listed.
      </p>
      <h2>8. Liability</h2>
      <p>
        To the extent permitted by law, Krafft is not liable for indirect losses. Nothing in these terms limits your
        rights under the Consumer Rights Protection Act 2009 or other Bangladeshi law.
      </p>
      <h2>9. Changes and governing law</h2>
      <p>
        We may update these terms and will notify you of material changes. These terms are governed by the laws of
        Bangladesh, and disputes fall under the courts of Dhaka.
      </p>
      <h2>10. Contact</h2>
      <p>
        <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
        {site.supportPhone && <> · {site.supportPhone}</>}
      </p>
    </>
  )
}
