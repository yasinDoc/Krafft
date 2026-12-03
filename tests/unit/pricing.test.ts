import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cartTotals, DEFAULT_COMMISSION_RATE, SHIPPING_AREAS, shippingFee } from '@/lib/pricing'

const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261203000000_init.sql'), 'utf8')

describe('pricing', () => {
  it('charges one delivery fee per shop', () => {
    expect(shippingFee('inside_dhaka', 1)).toBe(70)
    expect(shippingFee('outside_dhaka', 2)).toBe(260)
    expect(shippingFee('inside_dhaka', 0)).toBe(0)
  })

  it('computes cart totals', () => {
    const t = cartTotals(
      [
        { price: 1250.5, quantity: 2, creatorId: 'a' },
        { price: 300, quantity: 1, creatorId: 'a' },
        { price: 99.99, quantity: 3, creatorId: 'b' },
      ],
      'outside_dhaka',
    )
    expect(t).toEqual({ subtotal: 3100.97, shipping: 260, total: 3360.97, shops: 2 })
  })

  it('matches the database (source of truth)', () => {
    const fn = sql.slice(sql.indexOf('function public.shipping_fee_for'), sql.indexOf('-- place_order'))
    expect(fn).toContain(`when 'inside_dhaka' then ${SHIPPING_AREAS.inside_dhaka.fee} else ${SHIPPING_AREAS.outside_dhaka.fee} end`)
    expect(sql).toContain(`commission_rate  numeric(5,4) not null default ${DEFAULT_COMMISSION_RATE}`)
    expect(sql).toContain(`interval '30 minutes'`)
  })
})
