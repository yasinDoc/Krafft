import type { Metadata } from 'next'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Privacy policy' }

export default function PrivacyPage() {
  return (
    <>
      <h1 className="text-5xl font-semibold text-ink">Privacy policy</h1>
      <p className="text-sm text-muted">Last updated: 3 December 2026</p>
      <p>This policy explains what personal data Krafft collects, why, and your choices.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email address, mobile number.</li>
        <li>Order details: delivery address, items purchased, payment status (not your card or wallet PIN).</li>
        <li>Seller details: shop information and payout account (bKash/Nagad number or bank account).</li>
        <li>Technical data: a session cookie to keep you signed in, and basic server logs for security.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To process and deliver your orders, and send order updates.</li>
        <li>To pay sellers and prevent fraud.</li>
        <li>To provide support and meet legal and tax obligations.</li>
      </ul>
      <p>We do not sell your personal data, and we do not use advertising trackers.</p>
      <h2>Who we share it with</h2>
      <ul>
        <li>
          <strong>Sellers</strong> — only the name, phone and address needed to ship your order.
        </li>
        <li>
          <strong>Service providers</strong> — Supabase (database and login), SSLCommerz (payments), Cloudinary
          (images), Resend (email), and our hosting provider. Each processes data only on our instructions.
        </li>
        <li>
          <strong>Authorities</strong> — when required by Bangladeshi law.
        </li>
      </ul>
      <h2>Retention</h2>
      <p>
        We keep order records for as long as required for accounting and tax purposes. You can ask us to delete your
        account; we will remove your personal data except where we must keep it by law.
      </p>
      <h2>Your rights</h2>
      <p>
        You can view and update your details in your account, and request a copy or deletion of your data by emailing{' '}
        <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.
      </p>
      <h2>Security</h2>
      <p>
        Data is encrypted in transit, access is restricted by role, and payment details are handled entirely by
        SSLCommerz.
      </p>
    </>
  )
}
