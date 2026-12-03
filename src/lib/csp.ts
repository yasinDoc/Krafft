/**
 * Content-Security-Policy with a per-request nonce. Scripts only run if they
 * carry the nonce (Next.js adds it to its own scripts automatically), so an
 * injected <script> can't execute. Built in the proxy for every page request.
 */
export function buildCsp(nonce: string, opts: { dev: boolean; supabaseUrl?: string; https?: boolean }) {
  const supabaseHost = opts.supabaseUrl ? new URL(opts.supabaseUrl).host : '*.supabase.co'
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${opts.dev ? " 'unsafe-eval'" : ''}`,
    // Inline style *attributes* are used by next/image and toasts; far lower risk than scripts.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "font-src 'self'",
    `connect-src 'self' https://${supabaseHost} wss://${supabaseHost} https://api.cloudinary.com${opts.dev ? ' ws://localhost:*' : ''}`,
    "form-action 'self' https://*.sslcommerz.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    // Only when served over HTTPS; on plain-http local runs it would break every asset.
    ...(!opts.dev && opts.https !== false ? ['upgrade-insecure-requests'] : []),
  ]
  return directives.join('; ')
}

export function createNonce() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}
