/**
 * Database security tests: every attack from AUDIT.md P0 is attempted with a
 * normal user's credentials and must fail. Runs the real migration in PGlite.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { anon, createDb, IMG, service, SHIPPING, user, type Db } from './harness'

let t: Db
let buyer: string
let creator: { id: string; productId: string }

beforeAll(async () => {
  t = await createDb()
  buyer = await t.createUser('buyer@example.com', 'Ayesha Rahman')
  creator = await t.createCreator('riya', { price: 1000, stock: 5 })
}, 60_000)

async function placeOrder(actor: string, items: unknown, method = 'cod') {
  const [order] = await t.as<{ id: string; total: string; status: string }>(
    user(actor),
    `select * from public.place_order($1::jsonb, $2::jsonb, $3::public.payment_method)`,
    [JSON.stringify(items), JSON.stringify(SHIPPING), method],
  )
  return order!
}

describe('profiles', () => {
  it('creates a buyer profile on signup', async () => {
    const rows = await t.as(user(buyer), `select role, full_name from public.profiles where id = $1`, [buyer])
    expect(rows).toEqual([{ role: 'buyer', full_name: 'Ayesha Rahman' }])
  })

  it('ignores attempts to self-promote to admin', async () => {
    await t.as(user(buyer), `update public.profiles set role = 'admin', full_name = 'A R' where id = $1`, [buyer])
    const [row] = await t.sudo(`select role, full_name from public.profiles where id = $1`, [buyer])
    expect(row).toEqual({ role: 'buyer', full_name: 'A R' })
  })

  it('keeps the profile email in sync when the auth email changes', async () => {
    const id = await t.createUser('old@example.com')
    await t.sudo(`update auth.users set email = 'new@example.com' where id = $1`, [id])
    const [row] = await t.sudo(`select email from public.profiles where id = $1`, [id])
    expect(row).toEqual({ email: 'new@example.com' })
  })

  it("cannot read other users' profiles", async () => {
    const rows = await t.as(user(buyer), `select id from public.profiles where id = $1`, [creator.id])
    expect(rows).toHaveLength(0)
  })

  it('anon cannot read profiles', async () => {
    await expect(t.as(anon, `select * from public.profiles`)).resolves.toHaveLength(0)
  })
})

describe('creator profiles', () => {
  it('new shops start pending and cannot self-approve or change commission', async () => {
    const id = await t.createUser('sneaky@example.com')
    await t.as(
      user(id),
      `insert into public.creator_profiles (user_id, shop_name, username, status, commission_rate)
       values ($1, 'Sneaky', 'sneaky', 'approved', 0)`,
      [id],
    )
    await t.as(user(id), `update public.creator_profiles set status = 'approved', commission_rate = 0 where user_id = $1`, [id])
    const [row] = await t.sudo(`select status, commission_rate from public.creator_profiles where user_id = $1`, [id])
    expect(row).toEqual({ status: 'pending', commission_rate: '0.1200' })
    const [profile] = await t.sudo(`select role from public.profiles where id = $1`, [id])
    expect(profile).toEqual({ role: 'creator' })
  })

  it('pending shops and their products are hidden from the public', async () => {
    const pending = await t.createCreator('hidden', { approve: false })
    expect(await t.as(anon, `select 1 from public.creator_profiles where user_id = $1`, [pending.id])).toHaveLength(0)
    expect(await t.as(anon, `select 1 from public.products where id = $1`, [pending.productId])).toHaveLength(0)
    expect(await t.as(anon, `select 1 from public.products where id = $1`, [creator.productId])).toHaveLength(1)
  })

  it('payout details are private to the owner', async () => {
    await t.as(
      user(creator.id),
      `insert into public.creator_payout_details (creator_id, method, account_name, account_number)
       values ($1, 'bkash', 'Riya', '01711111111')`,
      [creator.id],
    )
    await expect(t.as(anon, `select * from public.creator_payout_details`)).rejects.toThrow(/permission denied/)
    expect(await t.as(user(buyer), `select * from public.creator_payout_details`)).toHaveLength(0)
    expect(await t.as(user(creator.id), `select * from public.creator_payout_details`)).toHaveLength(1)
  })
})

describe('products', () => {
  it('rejects non-Cloudinary image URLs', async () => {
    await expect(
      t.as(user(creator.id), `update public.products set images = $2 where id = $1`, [
        creator.productId,
        ['javascript:alert(1)'],
      ]),
    ).rejects.toThrow(/uploaded through Krafft|check constraint/)
  })

  it("cannot edit another creator's product", async () => {
    const other = await t.createCreator('other')
    await t.as(user(other.id), `update public.products set price = 1 where id = $1`, [creator.productId])
    const [row] = await t.sudo(`select price from public.products where id = $1`, [creator.productId])
    expect(row).toEqual({ price: '1000.00' })
  })

  it('cannot publish without a photo', async () => {
    await expect(
      t.as(
        user(creator.id),
        `insert into public.products (creator_id, title, price, category, stock, status)
         values ($1, 'No photo', 100, 'beauty', 3, 'active')`,
        [creator.id],
      ),
    ).rejects.toThrow(/photo/)
  })
})

describe('orders and money', () => {
  it('clients cannot write orders, order items, payments or payouts directly', async () => {
    const attempts = [
      `insert into public.orders (buyer_id, status, payment_method, subtotal, shipping_fee, total, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_area)
       values ('${buyer}', 'confirmed', 'cod', 1, 0, 1, 'x', '01712345678', 'xxxxxxxxxx', 'x', 'inside_dhaka')`,
      `insert into public.payouts (creator_id, amount, method) values ('${creator.id}', 99999, 'bkash')`,
      `insert into public.payments (order_id, tran_id, amount) values (gen_random_uuid(), 'x', 1)`,
    ]
    for (const sql of attempts) {
      await expect(t.as(user(creator.id), sql)).rejects.toThrow(/permission denied|row-level security/)
    }
  })

  it('anon cannot place orders', async () => {
    await expect(
      t.as(anon, `select public.place_order('[]'::jsonb, '{}'::jsonb, 'cod')`),
    ).rejects.toThrow(/permission denied/)
  })

  it('prices come from the database, stock is reserved and commission computed', async () => {
    const order = await placeOrder(buyer, [{ product_id: creator.productId, quantity: 2, price: 1 }])
    expect(order.total).toBe('2070.00') // 2 × 1000 + 70 shipping inside Dhaka
    const [item] = await t.as(
      user(buyer),
      `select unit_price, commission_amount, creator_payout, fulfillment_status from public.order_items where order_id = $1`,
      [order.id],
    )
    expect(item).toEqual({
      unit_price: '1000.00',
      commission_amount: '240.00',
      creator_payout: '1760.00',
      fulfillment_status: 'processing',
    })
    const [p] = await t.sudo(`select stock from public.products where id = $1`, [creator.productId])
    expect(p).toEqual({ stock: 3 })
  })

  it('buyers cannot update their order (e.g. mark as paid)', async () => {
    const order = await placeOrder(buyer, [{ product_id: creator.productId, quantity: 1 }], 'sslcommerz')
    await expect(
      t.as(user(buyer), `update public.orders set payment_status = 'paid', total = 1 where id = $1`, [order.id]),
    ).rejects.toThrow(/permission denied/)
    await t.as(user(buyer), `select public.cancel_order($1)`, [order.id])
  })

  it('refuses to oversell', async () => {
    await expect(placeOrder(buyer, [{ product_id: creator.productId, quantity: 50 }])).rejects.toThrow(
      /Quantity must be between 1 and 20|Only/,
    )
    await expect(placeOrder(buyer, [{ product_id: creator.productId, quantity: 4 }])).rejects.toThrow(/Only 3 left/)
  })

  it('charges one delivery fee per shop', async () => {
    const a = await t.createCreator('shopa', { price: 100, stock: 5 })
    const b = await t.createCreator('shopb', { price: 200, stock: 5 })
    const [order] = await t.as<{ subtotal: string; shipping_fee: string; total: string }>(
      user(buyer),
      `select * from public.place_order($1::jsonb, $2::jsonb, 'cod')`,
      [
        JSON.stringify([{ product_id: a.productId, quantity: 1 }, { product_id: b.productId, quantity: 2 }, { product_id: a.productId, quantity: 1 }]),
        JSON.stringify({ ...SHIPPING, area: 'outside_dhaka' }),
      ],
    )
    expect(order).toMatchObject({ subtotal: '600.00', shipping_fee: '260.00', total: '860.00' })
  })

  it('validates shipping details server-side', async () => {
    await expect(
      t.as(user(buyer), `select public.place_order($1::jsonb, $2::jsonb, 'cod')`, [
        JSON.stringify([{ product_id: creator.productId, quantity: 1 }]),
        JSON.stringify({ ...SHIPPING, phone: '12345' }),
      ]),
    ).rejects.toThrow(/shipping details/)
  })

  it("creators can't buy their own products", async () => {
    await expect(placeOrder(creator.id, [{ product_id: creator.productId, quantity: 1 }])).rejects.toThrow(/own product/)
  })

  it('cancelling releases stock', async () => {
    const before = (await t.sudo<{ stock: number }>(`select stock from public.products where id = $1`, [creator.productId]))[0]!.stock
    const order = await placeOrder(buyer, [{ product_id: creator.productId, quantity: 1 }])
    await t.as(user(buyer), `select public.cancel_order($1)`, [order.id])
    const [p] = await t.sudo(`select stock from public.products where id = $1`, [creator.productId])
    expect(p).toEqual({ stock: before })
  })

  it("cannot cancel someone else's order", async () => {
    const order = await placeOrder(buyer, [{ product_id: creator.productId, quantity: 1 }])
    await expect(t.as(user(creator.id), `select public.cancel_order($1)`, [order.id])).rejects.toThrow(/not found/)
    await t.as(user(buyer), `select public.cancel_order($1)`, [order.id])
  })
})

describe('online payments', () => {
  it('only the server can confirm a payment; amount must match; idempotent', async () => {
    const c = await t.createCreator('payme', { price: 500, stock: 10 })
    const order = await placeOrder(buyer, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    expect(order.status).toBe('pending_payment')

    await expect(
      t.as(user(buyer), `select public.start_payment($1, 'TX1')`, [order.id]),
    ).rejects.toThrow(/permission denied/)
    await t.as(service, `select public.start_payment($1, 'TX1')`, [order.id])

    await expect(
      t.as(user(buyer), `select public.confirm_payment('TX1', 'V1', 570, 'bkash', '{}')`),
    ).rejects.toThrow(/permission denied/)
    await expect(
      t.as(service, `select public.confirm_payment('TX1', 'V1', 1, 'bkash', '{}')`),
    ).rejects.toThrow(/Amount mismatch/)

    await t.as(service, `select public.confirm_payment('TX1', 'V1', 570, 'bkash', '{}')`)
    await t.as(service, `select public.confirm_payment('TX1', 'V1', 570, 'bkash', '{}')`)
    const [o] = await t.sudo(`select status, payment_status from public.orders where id = $1`, [order.id])
    expect(o).toEqual({ status: 'confirmed', payment_status: 'paid' })

    await expect(t.as(user(buyer), `select public.cancel_order($1)`, [order.id])).rejects.toThrow(/support team/)
  })

  it('unpaid orders expire and release stock', async () => {
    const c = await t.createCreator('expiry', { stock: 2 })
    const order = await placeOrder(buyer, [{ product_id: c.productId, quantity: 2 }], 'sslcommerz')
    expect((await t.sudo(`select status from public.products where id = $1`, [c.productId]))[0]).toEqual({ status: 'sold_out' })
    await t.sudo(`update public.orders set expires_at = now() - interval '1 minute' where id = $1`, [order.id])
    await expect(t.as(user(buyer), `select public.expire_stale_orders()`)).rejects.toThrow(/permission denied/)
    const [res] = await t.as<{ n: number }>(service, `select public.expire_stale_orders() as n`)
    expect(res!.n).toBeGreaterThanOrEqual(1)
    expect((await t.sudo(`select stock, status from public.products where id = $1`, [c.productId]))[0]).toEqual({
      stock: 2,
      status: 'active',
    })
  })
})

describe('fulfilment, earnings and reviews', () => {
  it('runs the full COD lifecycle with correct earnings', async () => {
    const c = await t.createCreator('lifecycle', { price: 2000, stock: 5 })
    const order = await placeOrder(buyer, [{ product_id: c.productId, quantity: 1 }])
    const [item] = await t.as<{ id: string }>(user(buyer), `select id from public.order_items where order_id = $1`, [order.id])

    // Reviews blocked before delivery
    await expect(
      t.as(user(buyer), `insert into public.reviews (product_id, buyer_id, rating) values ($1, $2, 5)`, [c.productId, buyer]),
    ).rejects.toThrow(/row-level security/)

    // Another creator can't touch it
    await expect(
      t.as(user(creator.id), `select public.update_fulfillment($1, 'shipped', 'Pathao', 'T1')`, [item!.id]),
    ).rejects.toThrow(/not found/)
    // Can't skip straight to delivered
    await expect(
      t.as(user(c.id), `select public.update_fulfillment($1, 'delivered')`, [item!.id]),
    ).rejects.toThrow(/Cannot move/)

    await t.as(user(c.id), `select public.update_fulfillment($1, 'shipped', 'Pathao', 'T1')`, [item!.id])
    // Cash on delivery: nothing is owed to the creator (their courier collects the cash).
    const [pending] = await t.as(user(c.id), `select * from public.creator_balance()`)
    expect(pending).toMatchObject({ earned: '0', pending: '0', cod_commission_owed: '0' })

    await t.as(user(c.id), `select public.update_fulfillment($1, 'delivered')`, [item!.id])
    const [o] = await t.sudo(`select status, payment_status from public.orders where id = $1`, [order.id])
    expect(o).toEqual({ status: 'completed', payment_status: 'paid' })

    // Delivered COD: the creator holds ৳2,070 cash and owes Krafft the 12% commission.
    const [bal] = await t.as(user(c.id), `select * from public.creator_balance()`)
    expect(bal).toMatchObject({ earned: '0', cod_commission_owed: '240.00', available: '-240.00' })

    // Creator sees shipping info for their item
    const rows = await t.as(user(c.id), `select shipping_phone from public.get_creator_order_items()`)
    expect(rows).toEqual([{ shipping_phone: SHIPPING.phone }])

    // Creator cannot read someone else's balance
    await expect(t.as(user(c.id), `select * from public.creator_balance($1)`, [creator.id])).rejects.toThrow(/Not allowed/)

    // Review now allowed, once
    await t.as(user(buyer), `insert into public.reviews (product_id, buyer_id, rating, comment) values ($1, $2, 5, 'Lovely')`, [
      c.productId,
      buyer,
    ])
    const reviews = await t.as(anon, `select reviewer_name, rating from public.public_reviews where product_id = $1`, [c.productId])
    expect(reviews).toEqual([{ reviewer_name: 'A', rating: 5 }])

    // Collections: creators can't record them, admins can
    await expect(
      t.as(user(c.id), `insert into public.payouts (creator_id, amount, method, kind) values ($1, 240, 'bkash', 'collection')`, [c.id]),
    ).rejects.toThrow(/row-level security/)
    const admin = await t.createUser('admin@example.com')
    await t.makeAdmin(admin)
    await t.as(
      user(admin),
      `insert into public.payouts (creator_id, amount, method, kind, created_by) values ($1, 240, 'bkash', 'collection', $2)`,
      [c.id, admin],
    )
    const [after] = await t.as(user(c.id), `select available, collected from public.creator_balance()`)
    expect(after).toEqual({ available: '0.00', collected: '240.00' })
  })

  it('only admins can list all creator balances', async () => {
    await expect(t.as(user(buyer), `select * from public.admin_creator_balances()`)).rejects.toThrow(/Not allowed/)
    await expect(t.as(anon, `select * from public.admin_creator_balances()`)).rejects.toThrow(/permission denied/)
    const admin = await t.createUser('admin3@example.com')
    await t.makeAdmin(admin)
    const rows = await t.as<{ creator_id: string; available: string }>(user(admin), `select * from public.admin_creator_balances()`)
    const lifecycle = await t.sudo<{ user_id: string }>(`select user_id from public.creator_profiles where username = 'lifecycle'`)
    expect(rows.find((r) => r.creator_id === lifecycle[0]!.user_id)?.available).toBe('0.00')
  })

  it('admins can approve creators and set commission', async () => {
    const pending = await t.createCreator('approveme', { approve: false })
    const admin = await t.createUser('admin2@example.com')
    await t.makeAdmin(admin)
    await t.as(user(admin), `update public.creator_profiles set status = 'approved', commission_rate = 0.1 where user_id = $1`, [
      pending.id,
    ])
    const [row] = await t.sudo<{ status: string; commission_rate: string; approved_at: unknown }>(
      `select status, commission_rate, approved_at from public.creator_profiles where user_id = $1`,
      [pending.id],
    )
    expect(row!.status).toBe('approved')
    expect(row!.commission_rate).toBe('0.1000')
    expect(row!.approved_at).not.toBeNull()
  })

  it('uses the image constant', () => {
    expect(IMG).toMatch(/^https:\/\/res\.cloudinary\.com\//)
  })
})

describe('seed', () => {
  it('applies cleanly on a fresh database', async () => {
    const { readFileSync } = await import('node:fs')
    const { join } = await import('node:path')
    const fresh = await (await import('./harness')).createDb()
    await fresh.db.exec(readFileSync(join(__dirname, '../../supabase/seed.sql'), 'utf8'))
    const rows = await fresh.as(anon, `select count(*)::int as n from public.products`)
    expect(rows).toEqual([{ n: 6 }])
  })
})

describe('API surface', () => {
  it('trigger functions are not callable as RPCs', async () => {
    const someone = await t.createUser('rpc-probe@example.com')
    for (const actor of [anon, user(someone)]) {
      await expect(t.as(actor, `select public.audit_admin_changes()`)).rejects.toThrow(/permission denied/)
    }
  })
})
