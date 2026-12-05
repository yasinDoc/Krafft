import type { Metadata } from 'next'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'About & contact' }

export default function AboutPage() {
  return (
    <>
      <p className="eyebrow">About Krafft</p>
      <h1 className="text-5xl font-semibold text-ink">A proper stage for handmade Bangladesh.</h1>
      <p>
        Thousands of talented makers across Bangladesh — stitching kantha, blending natural skincare, shaping clay and
        jute — sell through WhatsApp broadcasts and Instagram DMs, with no storefront and no protection for buyers.
        Krafft gives them a real shop, and gives buyers a trusted place to find something no one else has.
      </p>
      <h2>How we curate</h2>
      <p>
        Every shop is reviewed by our team before it goes live. We look for work that is made, not resold, and we
        remove listings that misrepresent how something was made.
      </p>
      <h2>How creators are paid</h2>
      <p>
        Creators keep the large majority of every sale. Krafft earns a commission only when a piece sells, and covers
        online payment fees. Payouts are made by bKash, Nagad or bank transfer after delivery.
      </p>
      <h2>Contact</h2>
      <ul>
        <li>
          Email: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
        </li>
        {site.supportPhone && <li>Phone: {site.supportPhone} (Sat–Thu, 10am–7pm)</li>}
        <li>Address: {site.address}</li>
      </ul>
    </>
  )
}
