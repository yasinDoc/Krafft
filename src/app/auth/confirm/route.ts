import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { safeNext } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * Landing route for links in auth emails (signup confirmation, password reset,
 * email change). Supports both the token_hash template and the PKCE code flow.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const code = searchParams.get('code')
  let next = safeNext(searchParams.get('next'))

  const supabase = await createClient()
  let ok = false

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    ok = !error
    if (type === 'recovery') next = '/reset-password'
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    ok = !error
  }

  if (!ok) return NextResponse.redirect(`${origin}/login?error=link_expired`)
  return NextResponse.redirect(`${origin}${next}`)
}
