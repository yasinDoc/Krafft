import { describe, expect, it } from 'vitest'
import { totp } from '../../e2e/totp'

describe('totp (RFC 6238 test vectors, SHA-1)', () => {
  // Secret "12345678901234567890" in base32; RFC 6238 appendix B, last 6 digits.
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1234567890, '005924'],
    [2000000000, '279037'],
  ])('t=%i → %s', (seconds, code) => {
    expect(totp(secret, seconds * 1000)).toBe(code)
  })
})
