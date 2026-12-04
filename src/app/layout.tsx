import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { DM_Sans, Noto_Sans_Bengali, Playfair_Display } from 'next/font/google'
import { Toaster } from 'sonner'
import { CartProvider } from '@/components/cart/cart-provider'
import { siteUrl } from '@/lib/env'
import { LocaleProvider } from '@/lib/i18n/client'
import { getLocale } from '@/lib/i18n/server'
import { site } from '@/lib/site'
import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
})

// Bangla glyphs. Browsers fetch it only when Bengali characters are rendered.
const bengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bengali',
  display: 'swap',
  preload: false,
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: 'website',
    siteName: site.name,
    locale: 'en_BD',
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: '#1a1612',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the per-request CSP nonce (set in src/proxy.ts) makes every page
  // render dynamically, which nonces require: a statically prerendered page
  // would ship scripts without the nonce and the CSP would block them.
  await headers()
  const locale = await getLocale()
  return (
    <html lang={locale} className={`${playfair.variable} ${dmSans.variable} ${bengali.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
        >
          Skip to content
        </a>
        <LocaleProvider locale={locale}>
          <CartProvider>{children}</CartProvider>
        </LocaleProvider>
        <Toaster position="bottom-center" richColors closeButton />
      </body>
    </html>
  )
}
