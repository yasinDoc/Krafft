import Link from 'next/link'

export const metadata = {
  title: 'Krafft Auth',
  description: 'Sign in or create your account',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-parchment">
      <header className="border-b border-stone/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/" className="text-ink font-display text-xl font-semibold">
            Krafft
          </Link>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-lg mx-auto bg-sand border border-stone/15 rounded-xl p-6 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
