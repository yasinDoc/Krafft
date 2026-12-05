import type { Metadata } from 'next'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Returns & refunds' }

export default function RefundsPage() {
  return (
    <>
      <h1 className="text-5xl font-semibold text-ink">Returns &amp; refunds</h1>
      <p className="text-sm text-muted">Last updated: 3 December 2026</p>
      <h2>Cancelling an order</h2>
      <ul>
        <li>Unpaid and cash-on-delivery orders can be cancelled from your order page until a seller ships.</li>
        <li>
          Paid orders that haven&apos;t shipped can be cancelled by contacting us — we&apos;ll refund you in full.
        </li>
      </ul>
      <h2>Returns</h2>
      <p>
        If an item arrives damaged, is not as described, or is the wrong item, contact us within <strong>7 days</strong>{' '}
        of delivery with your order number and photos. We&apos;ll arrange a return, replacement or refund.
      </p>
      <p>
        For hygiene reasons, opened beauty and skincare products can only be returned if they arrived damaged or not
        as described. Made-to-order and personalised items can be returned only if faulty.
      </p>
      <h2>Refunds</h2>
      <ul>
        <li>Refunds are made to the original payment method (bKash, Nagad, card or bank).</li>
        <li>
          We aim to complete refunds within 10 working days of approval, in line with the Digital Commerce Operation
          Guidelines 2021.
        </li>
        <li>Delivery charges are refunded when the return is due to a seller error.</li>
      </ul>
      <h2>Contact</h2>
      <p>
        <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
        {site.supportPhone && <> · {site.supportPhone}</>}
      </p>
    </>
  )
}
