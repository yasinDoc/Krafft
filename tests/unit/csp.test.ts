import { describe, expect, it } from 'vitest'
import { buildCsp, createNonce } from '@/lib/csp'

describe('CSP', () => {
  it('only allows scripts carrying the nonce in production', () => {
    const csp = buildCsp('abc123', { dev: false, supabaseUrl: 'https://xyz.supabase.co' })
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'")
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/)
    expect(csp).toContain('connect-src')
    expect(csp).toContain('https://xyz.supabase.co')
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('upgrade-insecure-requests')
  })
  it('allows a local http Supabase with its own scheme', () => {
    const csp = buildCsp('n', { dev: false, supabaseUrl: 'http://127.0.0.1:54321', https: false })
    expect(csp).toContain('http://127.0.0.1:54321 ws://127.0.0.1:54321')
    expect(csp).not.toContain('https://127.0.0.1')
  })
  it('skips the https upgrade on plain-http hosts', () => {
    expect(buildCsp('n', { dev: false, https: false })).not.toContain('upgrade-insecure-requests')
  })
  it('relaxes only what dev tooling needs', () => {
    const csp = buildCsp('n', { dev: true })
    expect(csp).toContain("'unsafe-eval'")
    expect(csp).not.toContain('upgrade-insecure-requests')
  })
  it('creates unique, unguessable nonces', () => {
    const nonces = new Set(Array.from({ length: 100 }, createNonce))
    expect(nonces.size).toBe(100)
    expect([...nonces][0]).toMatch(/^[A-Za-z0-9+/]{22}==$/)
  })
})
