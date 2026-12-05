export const site = {
  name: 'Krafft',
  tagline: 'Handmade in Bangladesh',
  description:
    'A curated marketplace for independent fashion, beauty and handcraft creators in Bangladesh. Every piece is made by a real person — meet them.',
  // Set NEXT_PUBLIC_SUPPORT_EMAIL / NEXT_PUBLIC_SUPPORT_PHONE in production;
  // /api/health reports "degraded" until they are configured.
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@krafft.com.bd',
  // No placeholder: a made-up number would send customers' calls to a stranger.
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || null,
  legalName: 'Krafft',
  address: 'Dhaka, Bangladesh',
} as const

export const CATEGORIES = [
  { slug: 'fashion', label: 'Fashion', blurb: 'Kantha, block-print, handloom and tailored pieces' },
  { slug: 'beauty', label: 'Beauty', blurb: 'Small-batch skincare, soaps and natural oils' },
  { slug: 'handcraft', label: 'Handcraft', blurb: 'Jewellery, pottery, jute, bamboo and home' },
] as const

export type CategorySlug = (typeof CATEGORIES)[number]['slug']

export function categoryLabel(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.label ?? slug
}
