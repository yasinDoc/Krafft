import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/env'
import { CATEGORIES } from '@/lib/site'
import { createAdminClient } from '@/lib/supabase/admin'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/products`, changeFrequency: 'daily', priority: 0.9 },
    ...CATEGORIES.map((c) => ({ url: `${base}/products?category=${c.slug}`, changeFrequency: 'daily' as const, priority: 0.8 })),
    { url: `${base}/sell`, changeFrequency: 'monthly', priority: 0.6 },
    ...['about', 'terms', 'privacy', 'refunds', 'seller-terms'].map((p) => ({
      url: `${base}/${p}`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
  ]

  try {
    // Public data only: approved shops and their live products.
    const db = createAdminClient()
    const [{ data: shops }, { data: products }] = await Promise.all([
      db.from('creator_profiles').select('username, updated_at').eq('status', 'approved'),
      db
        .from('products')
        .select('id, updated_at, creator:creator_profiles!inner(status)')
        .in('status', ['active', 'sold_out'])
        .eq('creator.status', 'approved')
        .limit(45_000),
    ])
    return [
      ...staticPages,
      ...(shops ?? []).map((s) => ({ url: `${base}/shop/${s.username}`, lastModified: s.updated_at, priority: 0.7 })),
      ...(products ?? []).map((p) => ({ url: `${base}/products/${p.id}`, lastModified: p.updated_at, priority: 0.8 })),
    ]
  } catch {
    return staticPages
  }
}
