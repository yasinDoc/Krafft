import '../styles/globals.css'
import { CartProvider } from '@/context/CartContext'
import { Cormorant_Garamond, Outfit } from 'next/font/google'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
})

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-outfit',
})

export const metadata = {
  title: 'Krafft',
  description: 'Marketplace for handcraft creators',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${outfit.variable}`}>
      <body className="font-sans bg-parchment text-ink">
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  )
}
