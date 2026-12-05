import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { buildCsp, createNonce } from '@/lib/csp'
import type { Database } from '@/types/database'

const PROTECTED_PREFIXES = ['/account', '/orders', '/checkout', '/creator', '/admin', '/mfa']

/**
 * Runs before every page request:
 *  1. issues a fresh CSP nonce (request header `x-nonce` + response CSP header)
 *  2. refreshes the Supabase session cookie
 *  3. bounces signed-out visitors away from protected areas
 * Role checks (creator/admin) happen in the layouts, which can query the database.
 */
export async function updateSession(request: NextRequest) {
  const nonce = createNonce()
  const csp = buildCsp(nonce, {
    dev: process.env.NODE_ENV === 'development',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    https: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https',
  })

  // Request headers for the page render, rebuilt whenever Supabase refreshes cookies.
  const forward = () => {
    const headers = new Headers(request.headers)
    headers.set('x-nonce', nonce)
    headers.set('Content-Security-Policy', csp)
    // Lets layouts (which can't see the URL) send people back where they were going.
    headers.set('x-pathname', request.nextUrl.pathname + request.nextUrl.search)
    return NextResponse.next({ request: { headers } })
  }

  let response = forward()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = forward()
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
        },
      },
    },
  )

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)

  const { pathname, search } = request.nextUrl
  if (!signedIn && PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = `?next=${encodeURIComponent(pathname + search)}`
    const redirect = NextResponse.redirect(url)
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    return redirect
  }

  response.headers.set('Content-Security-Policy', csp)
  return response
}
