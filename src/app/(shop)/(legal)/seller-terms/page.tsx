import type { Metadata } from 'next'
import { DEFAULT_COMMISSION_RATE } from '@/lib/pricing'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Seller agreement' }

export default function SellerTermsPage() {
  return (
    <>
      <h1 className="text-5xl font-semibold text-ink">Seller agreement</h1>
      <p className="text-sm text-muted">Last updated: 5 December 2026</p>
      <p>
        This agreement applies to creators selling on Krafft, in addition to our general Terms of Service.
      </p>
      <h2>1. Eligibility and verification</h2>
      <ul>
        <li>You must make, design or substantially hand-finish what you sell. Reselling mass-produced goods is not allowed.</li>
        <li>New shops are reviewed before going live. We may ask for photos of your making process.</li>
        <li>You are responsible for any trade licence or tax registration your business requires.</li>
      </ul>
      <h2>2. Fees</h2>
      <ul>
        <li>Joining and listing are free.</li>
        <li>
          Krafft charges a commission of {Math.round(DEFAULT_COMMISSION_RATE * 100)}% of the item price on each sale.
          Delivery fees are not commissioned: you ship each parcel with your own courier account and keep the delivery
          fee the buyer paid for it. Your rate is shown in your dashboard and any change is notified 30 days ahead.
        </li>
        <li>Krafft pays online payment gateway fees.</li>
      </ul>
      <h2>3. Listings</h2>
      <ul>
        <li>Photos and descriptions must accurately show the item you will send.</li>
        <li>Keep stock up to date. Repeated cancellations due to stock errors may lead to suspension.</li>
        <li>Beauty products must list ingredients and must be safe for use.</li>
      </ul>
      <h2>4. Fulfilment</h2>
      <ul>
        <li>Dispatch confirmed orders within 2 working days and add the courier and tracking number.</li>
        <li>Package items securely. You are responsible for items until they are delivered.</li>
        <li>Mark items as delivered only once the buyer has received them.</li>
      </ul>
      <h2>5. Payments, payouts and settlement</h2>
      <ul>
        <li>
          <strong>Online payments</strong> (bKash, Nagad, cards via SSLCommerz) are received by Krafft. Once an item is
          delivered, Krafft owes you the item price minus commission, plus the delivery fee.
        </li>
        <li>
          <strong>Cash on delivery</strong> is collected by your courier and paid to you. You owe Krafft the commission on
          those items once they are delivered.
        </li>
        <li>
          Both are netted in your Earnings page. When Krafft owes you, we pay out at least every 7 days to your bKash,
          Nagad or bank account. When you owe Krafft, please settle within 7 days by bKash, Nagad or bank transfer.
        </li>
        <li>Refunds for faulty or misdescribed items are deducted from your balance.</li>
      </ul>
      <h2>6. Suspension</h2>
      <p>
        We may pause or remove listings, or suspend a shop, for misrepresentation, repeated late shipping, poor
        quality, or any breach of this agreement. We&apos;ll tell you why and give you a chance to respond, except in
        cases of fraud.
      </p>
      <h2>7. Contact</h2>
      <p>
        <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
      </p>
    </>
  )
}
