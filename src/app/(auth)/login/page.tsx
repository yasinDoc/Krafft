import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer, safeNext } from '@/lib/auth'
import { LoginForm } from '../auth-forms'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams
  const next = safeNext(params.next)
  if (await getViewer()) redirect(next)

  return (
    <>
      <h1 className="text-3xl font-semibold">Welcome back</h1>
      <p className="mt-2 mb-8 text-muted">Sign in to shop, track orders or manage your shop.</p>
      {params.error === 'link_expired' && (
        <p role="alert" className="mb-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          That link has expired or was already used. Please sign in or request a new one.
        </p>
      )}
      <LoginForm next={next} />
      <p className="mt-8 text-center text-sm text-muted">
        New to Krafft?{' '}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </>
  )
}
