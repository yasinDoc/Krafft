import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }))
const { sendSms, toBdMsisdn } = await import('@/lib/sms')

const fetchMock = vi.fn()
beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => ({ response_code: 202 }) })
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('SMS_API_KEY', 'key')
  vi.stubEnv('SMS_SENDER_ID', '8809617')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('toBdMsisdn', () => {
  it.each([
    ['01712345678', '8801712345678'],
    ['8801712345678', '8801712345678'],
    ['+880 1712-345678', '8801712345678'],
    ['01212345678', null],
    ['12345', null],
  ])('%s -> %s', (input, out) => expect(toBdMsisdn(input)).toBe(out))
})

describe('sendSms', () => {
  it('is off without credentials', async () => {
    vi.stubEnv('SMS_API_KEY', '')
    await expect(sendSms('01712345678', 'hi')).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends to the gateway in international format', async () => {
    await expect(sendSms('01712345678', 'Order confirmed')).resolves.toBe(true)
    const url = new URL(String(fetchMock.mock.calls[0]![0]))
    expect(url.searchParams.get('number')).toBe('8801712345678')
    expect(url.searchParams.get('senderid')).toBe('8809617')
    expect(url.searchParams.get('message')).toBe('Order confirmed')
  })

  it('reports gateway errors without throwing', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ response_code: 1007, error_message: 'Balance insufficient' }) })
    await expect(sendSms('01712345678', 'x')).resolves.toBe(false)
    fetchMock.mockRejectedValue(new Error('network'))
    await expect(sendSms('01712345678', 'x')).resolves.toBe(false)
  })

  it('skips invalid numbers', async () => {
    await expect(sendSms('123', 'x')).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
