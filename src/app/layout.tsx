import '../styles/globals.css'

export const metadata = {
  title: 'Krafft',
  description: 'Marketplace for handcraft creators',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  )
}
