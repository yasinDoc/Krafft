import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/env'

export default function robots(): MetadataRoute.Robots {
  const production = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : process.env.NODE_ENV === 'production'
  return {
    rules: production
      ? {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/creator', '/account', '/orders', '/checkout', '/cart', '/api/', '/auth/'],
        }
      : { userAgent: '*', disallow: '/' }, // keep previews/staging out of search
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
