import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
let reqHeaders = new Headers()
vi.mock('next/headers', () => ({ headers: async () => reqHeaders }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc: (...a: unknown[]) => rpc(...a) }) }))

const { clientIp, rateKey, rateLimit } = await import('@/lib/rate-limit')

beforeEach(() => {
  rpc.mockReset()
  reqHeaders = new Headers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('clientIp', () => {
  it('prefers x-real-ip, then the first x-forwarded-for hop', () => {
    expect(clientIp(new Headers({ 'x-real-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' }))).toBe('1.2.3.4')
    expect(clientIp(new Headers({ 'x-forwarded-for': '5.6.7.8, 10.0.0.1' }))).toBe('5.6.7.8')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})

describe('rateKey', () => {
  it('never contains the raw identifier', () => {
    const key = rateKey('search', 'ip:203.0.113.7')
    expect(key).toMatch(/^search:[0-9a-f]{32}$/)
    expect(key).not.toContain('203.0.113.7')
    expect(rateKey('search', 'ip:203.0.113.7')).toBe(key)
    expect(rateKey('search', 'ip:203.0.113.8')).not.toBe(key)
  })
})

describe('rateLimit', () => {
  it('keys by user when signed in, otherwise by IP, with the rule for the action', async () => {
    rpc.mockResolvedValue({ data: true, error: null })
    reqHeaders = new Headers({ 'x-real-ip': '203.0.113.7' })
    await rateLimit('search')
    await rateLimit('review', 'user-1')
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_key: rateKey('search', 'ip:203.0.113.7'), p_limit: 40, p_window_seconds: 60 })
    expect(rpc.mock.calls[1]![1]).toMatchObject({ p_key: rateKey('review', 'u:user-1'), p_limit: 10 })
  })

  it('blocks when the database says so', async () => {
    rpc.mockResolvedValue({ data: false, error: null })
    await expect(rateLimit('search')).resolves.toBe(false)
  })

  it('fails open if the limiter itself errors', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'db down' } })
    await expect(rateLimit('search')).resolves.toBe(true)
    rpc.mockRejectedValue(new Error('network'))
    await expect(rateLimit('search')).resolves.toBe(true)
  })
})
