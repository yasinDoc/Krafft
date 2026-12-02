import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer, safeNext } from '@/lib/auth'
import { SignupForm } from '../auth-forms'

export const metadata: Metadata = { title: 'Create account', robots: { index: false } }

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const params = await searchParams
  const next = safeNext(params.next)
  if (await getViewer()) redirect(next)

  const selling = next.startsWith('/creator')
  return (
    <>
      <h1 className="text-3xl font-semibold">{selling ? 'Open your shop' : 'Create your account'}</h1>
      <p className="mt-2 mb-8 text-muted">
        {selling
          ? 'Start with an account — then tell us about your craft. Free to join, no listing fees.'
          : 'Discover handmade pieces from independent creators across Bangladesh.'}
      </p>
      <SignupForm next={next} />
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </>
  )
}
