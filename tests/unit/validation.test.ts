import { describe, expect, it } from 'vitest'
import { bdPhone, checkoutSchema, normalizeUsername, productSchema, shopSchema } from '@/lib/validation'

const uuid = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b'

describe('bdPhone', () => {
  it.each([
    ['01712345678', '01712345678'],
    ['+8801712345678', '01712345678'],
    ['8801912-345-678', '01912345678'],
    ['017 1234 5678', '01712345678'],
  ])('accepts %s', (input, out) => {
    expect(bdPhone.parse(input)).toBe(out)
  })
  it.each(['0171234567', '01212345678', '+441712345678', 'abc'])('rejects %s', (input) => {
    expect(bdPhone.safeParse(input).success).toBe(false)
  })
})

describe('usernames', () => {
  it('normalizes shop names into usernames', () => {
    expect(normalizeUsername('  Nakshi Ghor!! ')).toBe('nakshi-ghor')
    expect(normalizeUsername('--a--b--')).toBe('a-b')
  })
  it('rejects reserved and malformed usernames', () => {
    expect(shopSchema.safeParse({ shopName: 'Admin shop', username: 'admin' }).success).toBe(false)
    expect(shopSchema.safeParse({ shopName: 'Good', username: 'a--b' }).success).toBe(false)
    expect(shopSchema.safeParse({ shopName: 'Good', username: 'nakshi-ghor' }).success).toBe(true)
  })
})

describe('productSchema', () => {
  const base = { title: 'Kantha quilt', price: '1500', category: 'handcraft', stock: '3', status: 'active', images: [] }
  it('coerces numbers and rounds price', () => {
    const p = productSchema.parse({ ...base, price: '1500.555' })
    expect(p.price).toBe(1500.56)
    expect(p.stock).toBe(3)
  })
  it('only accepts Cloudinary images', () => {
    expect(productSchema.safeParse({ ...base, images: ['https://evil.com/x.jpg'] }).success).toBe(false)
    expect(
      productSchema.safeParse({ ...base, images: ['https://res.cloudinary.com/krafft/image/upload/v1/a.jpg'] }).success,
    ).toBe(true)
  })
  it('accepts optional photo descriptions up to 200 characters', () => {
    expect(productSchema.parse(base).imageAlts).toEqual([])
    expect(productSchema.parse({ ...base, imageAlts: ['  Indigo quilt on a bed  '] }).imageAlts).toEqual(['Indigo quilt on a bed'])
    expect(productSchema.safeParse({ ...base, imageAlts: ['x'.repeat(201)] }).success).toBe(false)
  })
  it('rejects bad prices and statuses', () => {
    expect(productSchema.safeParse({ ...base, price: '5' }).success).toBe(false)
    expect(productSchema.safeParse({ ...base, status: 'archived' }).success).toBe(false)
  })
})

describe('checkoutSchema', () => {
  const base = {
    items: [{ productId: uuid, quantity: 2 }],
    name: 'Ayesha',
    phone: '01712345678',
    address: 'House 1, Road 2, Dhanmondi',
    city: 'Dhaka',
    area: 'inside_dhaka',
    paymentMethod: 'cod',
  }
  it('accepts a valid checkout', () => {
    expect(checkoutSchema.safeParse(base).success).toBe(true)
  })
  it('rejects empty carts and oversized quantities', () => {
    expect(checkoutSchema.safeParse({ ...base, items: [] }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...base, items: [{ productId: uuid, quantity: 21 }] }).success).toBe(false)
  })
  it('ignores client-supplied prices entirely', () => {
    const parsed = checkoutSchema.parse({ ...base, items: [{ productId: uuid, quantity: 1, price: 1 }] })
    expect(parsed.items[0]).toEqual({ productId: uuid, quantity: 1 })
  })
})
