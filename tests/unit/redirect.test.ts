import { describe, expect, it } from 'vitest'
import { safeNext } from '@/lib/redirect'

describe('safeNext', () => {
  it.each([
    ['/orders', '/orders'],
    ['/products?category=beauty', '/products?category=beauty'],
    ['https://evil.com', '/'],
    ['//evil.com', '/'],
    [String.raw`/\evil.com`, '/'],
    [String.raw`/foo\bar`, '/'],
    ['/\nfoo', '/'],
    ['javascript:alert(1)', '/'],
    [undefined, '/'],
    [42, '/'],
  ])('%s -> %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })
})
