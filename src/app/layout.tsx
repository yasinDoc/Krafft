import '../styles/globals.css'
import { CartProvider } from '@/context/CartContext'

export const metadata = {
  title: 'Krafft',
  description: 'Marketplace for handcraft creators',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  )
}
