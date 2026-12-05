/**
 * Tests for docs/PRODUCTION_READINESS.md fixes: order limits (P0-4), refunds
 * (P0-5), DB-enforced image ownership (P1-1), delivery fee share and the COD
 * model (P1-2/3), admin audit log (P2-4) and account deletion (P2-5).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { anon, createDb, imgFor, service, SHIPPING, user, type Db } from './harness'

let t: Db
let admin: string

beforeAll(async () => {
  t = await createDb()
  admin = await t.createUser('ops@example.com', 'Ops Admin')
  await t.makeAdmin(admin)
}, 60_000)

let seq = 0
async function newBuyer() {
  return t.createUser(`buyer${++seq}@example.com`, `Buyer ${seq}`)
}

async function order(buyerId: string, items: { product_id: string; quantity: number }[], method = 'cod', area = 'inside_dhaka') {
  const [o] = await t.as<{ id: string; total: string; shipping_fee: string; status: string }>(
    user(buyerId),
    `select * from public.place_order($1::jsonb, $2::jsonb, $3::public.payment_method)`,
    [JSON.stringify(items), JSON.stringify({ ...SHIPPING, area }), method],
  )
  return o!
}

async function pay(orderId: string, tranId: string, amount: string) {
  await t.as(service, `select public.start_payment($1, $2)`, [orderId, tranId])
  await t.as(service, `select public.confirm_payment($1, $1 || '-val', $2::numeric, 'bkash', '{}')`, [tranId, amount])
}

async function deliverAll(orderId: string, creatorId: string) {
  const items = await t.sudo<{ id: string }>(`select id from public.order_items where order_id = $1 and creator_id = $2`, [
    orderId,
    creatorId,
  ])
  for (const i of items) {
    await t.as(user(creatorId), `select public.update_fulfillment($1, 'shipped', 'Pathao', 'T')`, [i.id])
    await t.as(user(creatorId), `select public.update_fulfillment($1, 'delivered')`, [i.id])
  }
}

describe('order limits (P0-4)', () => {
  it('caps open cash-on-delivery orders at 3 per buyer, but still allows paying online', async () => {
    const c = await t.createCreator('codcap', { price: 100, stock: 50 })
    const b = await newBuyer()
    for (let i = 0; i < 3; i++) await order(b, [{ product_id: c.productId, quantity: 1 }])
    await expect(order(b, [{ product_id: c.productId, quantity: 1 }])).rejects.toThrow(/3 cash-on-delivery orders/)
    await expect(order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')).resolves.toMatchObject({
      status: 'pending_payment',
    })
  })

  it('a delivered COD order frees up a slot', async () => {
    const c = await t.createCreator('codslot', { price: 100, stock: 50 })
    const b = await newBuyer()
    const first = await order(b, [{ product_id: c.productId, quantity: 1 }])
    await order(b, [{ product_id: c.productId, quantity: 1 }])
    await order(b, [{ product_id: c.productId, quantity: 1 }])
    await deliverAll(first.id, c.id)
    await expect(order(b, [{ product_id: c.productId, quantity: 1 }])).resolves.toMatchObject({ status: 'confirmed' })
  })

  it('caps total orders per hour at 10', async () => {
    const c = await t.createCreator('hourcap', { price: 100, stock: 50 })
    const b = await newBuyer()
    // 10 recent non-cancelled orders already exist.
    for (let i = 0; i < 10; i++) {
      await t.sudo(
        `insert into public.orders (buyer_id, status, payment_method, subtotal, shipping_fee, total, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_area)
         values ($1, 'completed', 'cod', 100, 70, 170, 'x', '01712345678', 'xxxxxxxxxx', 'Dhaka', 'inside_dhaka')`,
        [b],
      )
    }
    await expect(order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')).rejects.toThrow(/lot of orders/)
  })
})

describe('delivery fee share (P1-2)', () => {
  it('gives each shop exactly its own parcel fee', async () => {
    const a = await t.createCreator('sharea', { price: 100, stock: 10 })
    const b2 = await t.createCreator('shareb', { price: 200, stock: 10 })
    const second = await t.sudo<{ id: string }>(
      `insert into public.products (creator_id, title, price, category, images, stock, status)
       values ($1, 'Second item', 50, 'beauty', $2, 5, 'active') returning id`,
      [a.id, [imgFor(a.id)]],
    )
    const b = await newBuyer()
    const o = await order(
      b,
      [
        { product_id: a.productId, quantity: 1 },
        { product_id: second[0]!.id, quantity: 2 },
        { product_id: b2.productId, quantity: 1 },
      ],
      'cod',
      'outside_dhaka',
    )
    expect(o.shipping_fee).toBe('260.00')
    const shares = await t.sudo<{ creator_id: string; share: string }>(
      `select creator_id, sum(shipping_share)::text as share from public.order_items where order_id = $1 group by creator_id`,
      [o.id],
    )
    expect(Object.fromEntries(shares.map((s) => [s.creator_id, s.share]))).toEqual({ [a.id]: '130.00', [b2.id]: '130.00' })
  })
})

describe('creator balances: online vs cash on delivery (P1-3)', () => {
  it('online sale: Krafft owes the creator payout + delivery share after delivery', async () => {
    const c = await t.createCreator('online', { price: 1000, stock: 5 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await pay(o.id, `TX-online-${o.id}`, o.total)

    const [inFlight] = await t.as(user(c.id), `select * from public.creator_balance()`)
    expect(inFlight).toMatchObject({ earned: '0', pending: '950.00' }) // 880 payout + 70 delivery

    await deliverAll(o.id, c.id)
    const [done] = await t.as(user(c.id), `select * from public.creator_balance()`)
    expect(done).toMatchObject({ earned: '950.00', cod_commission_owed: '0', available: '950.00' })

    await t.as(user(admin), `insert into public.payouts (creator_id, amount, method, created_by) values ($1, 950, 'bkash', $2)`, [
      c.id,
      admin,
    ])
    const [paid] = await t.as(user(c.id), `select available, paid_out from public.creator_balance()`)
    expect(paid).toEqual({ available: '0.00', paid_out: '950.00' })
  })

  it('mixed: online earnings are netted against COD commission owed', async () => {
    const c = await t.createCreator('mixed', { price: 1000, stock: 5 })
    const b = await newBuyer()
    const online = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await pay(online.id, `TX-mixed-${online.id}`, online.total)
    const cod = await order(b, [{ product_id: c.productId, quantity: 1 }], 'cod')
    await deliverAll(online.id, c.id)
    await deliverAll(cod.id, c.id)
    const [bal] = await t.as(user(c.id), `select earned, cod_commission_owed, available from public.creator_balance()`)
    expect(bal).toEqual({ earned: '950.00', cod_commission_owed: '120.00', available: '830.00' })
  })
})

describe('refunds (P0-5)', () => {
  it('cancelling a paid order marks the refund as due, not done', async () => {
    const c = await t.createCreator('refundme', { price: 500, stock: 5 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await pay(o.id, `TX-refund-${o.id}`, o.total)

    await t.as(user(admin), `select public.cancel_order($1)`, [o.id])
    const [cancelled] = await t.sudo<{ status: string; payment_status: string; due: boolean; refunded_at: unknown }>(
      `select status, payment_status, refund_due_at is not null as due, refunded_at from public.orders where id = $1`,
      [o.id],
    )
    expect(cancelled).toEqual({ status: 'cancelled', payment_status: 'paid', due: true, refunded_at: null })

    await expect(t.as(user(b), `select public.mark_refunded($1, 'R1')`, [o.id])).rejects.toThrow(/Not allowed/)
    await expect(t.as(user(admin), `select public.mark_refunded($1, ' ')`, [o.id])).rejects.toThrow(/refund reference/)
    await t.as(user(admin), `select public.mark_refunded($1, 'SSL-REF-123')`, [o.id])
    const [refunded] = await t.sudo(`select payment_status, refund_reference from public.orders where id = $1`, [o.id])
    expect(refunded).toEqual({ payment_status: 'refunded', refund_reference: 'SSL-REF-123' })
    await expect(t.as(user(admin), `select public.mark_refunded($1, 'again')`, [o.id])).rejects.toThrow(/no refund due/)
  })

  it('a payment arriving after the order expired is flagged for refund', async () => {
    const c = await t.createCreator('latepay', { price: 500, stock: 5 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await t.as(service, `select public.start_payment($1, $2)`, [o.id, `TX-late-${o.id}`])
    await t.sudo(`update public.orders set expires_at = now() - interval '1 minute' where id = $1`, [o.id])
    await t.as(service, `select public.expire_stale_orders()`)
    await t.as(service, `select public.confirm_payment($1, $1 || '-val', $2::numeric, 'bkash', '{}')`, [`TX-late-${o.id}`, o.total])
    const [row] = await t.sudo(`select status, payment_status, refund_due_at is not null as due from public.orders where id = $1`, [o.id])
    expect(row).toEqual({ status: 'cancelled', payment_status: 'paid', due: true })
  })
})

describe('image ownership enforced in the database (P1-1)', () => {
  it("rejects images from another user's folder or another cloud, even via the API", async () => {
    const c = await t.createCreator('imgowner')
    const other = await t.createCreator('imgother')
    const set = (url: string) =>
      t.as(user(c.id), `update public.products set images = $2 where id = $1`, [c.productId, [url]])

    await expect(set(imgFor(other.id))).rejects.toThrow(/uploaded through Krafft/)
    await expect(set(`https://res.cloudinary.com/krafft/image/upload/v1/krafft/products/${c.id}/../x.jpg`)).rejects.toThrow(
      /uploaded through Krafft/,
    )
    await expect(set(imgFor(c.id, 'products', 'new.jpg'))).resolves.toBeDefined()

    // Once the cloud name is configured, other clouds are rejected too.
    await t.sudo(`update public.app_settings set cloudinary_cloud_name = 'krafft'`)
    await expect(
      set(`https://res.cloudinary.com/evilcloud/image/upload/v1/krafft/products/${c.id}/a.jpg`),
    ).rejects.toThrow(/uploaded through Krafft/)
    await expect(set(imgFor(c.id, 'products', 'ok.jpg'))).resolves.toBeDefined()
  })

  it('applies to shop photos, and existing photos never block unrelated edits', async () => {
    const c = await t.createCreator('shopphotos')
    await expect(
      t.as(user(c.id), `update public.creator_profiles set avatar_url = $2 where user_id = $1`, [
        c.id,
        imgFor('someone-else', 'shops'),
      ]),
    ).rejects.toThrow(/uploaded through Krafft/)
    await t.as(user(c.id), `update public.creator_profiles set avatar_url = $2 where user_id = $1`, [c.id, imgFor(c.id, 'shops')])

    // A legacy image set by an admin stays put while the creator edits the title.
    await t.sudo(`update public.products set images = array['https://res.cloudinary.com/demo/image/upload/sample.jpg'] where id = $1`, [
      c.productId,
    ])
    await expect(
      t.as(user(c.id), `update public.products set title = 'Renamed quilt' where id = $1`, [c.productId]),
    ).resolves.toBeDefined()
  })

  it('app settings are not readable by clients', async () => {
    await expect(t.as(anon, `select * from public.app_settings`)).rejects.toThrow(/permission denied/)
    const c = await t.createCreator('settingsreader')
    await expect(t.as(user(c.id), `select * from public.app_settings`)).rejects.toThrow(/permission denied/)
  })
})

describe('admin audit log (P2-4)', () => {
  it('records admin actions and is readable only by admins', async () => {
    const c = await t.createCreator('audited', { approve: false })
    await t.as(user(admin), `update public.creator_profiles set status = 'approved' where user_id = $1`, [c.id])
    await t.as(user(admin), `update public.products set status = 'paused' where id = $1`, [c.productId])

    const events = await t.as<{ action: string; actor_id: string }>(
      user(admin),
      `select action, actor_id from public.admin_events where entity_id in ($1, $2) order by id`,
      [c.id, c.productId],
    )
    expect(events).toEqual([
      { action: 'shop.review', actor_id: admin },
      { action: 'product.status', actor_id: admin },
    ])

    expect(await t.as(user(c.id), `select * from public.admin_events`)).toHaveLength(0)
    await expect(
      t.as(user(admin), `insert into public.admin_events (action, entity, entity_id) values ('x', 'y', 'z')`),
    ).rejects.toThrow(/permission denied/)
  })

  it("does not log a creator's own changes", async () => {
    const c = await t.createCreator('selfedit')
    await t.as(user(c.id), `update public.products set status = 'paused' where id = $1`, [c.productId])
    expect(await t.sudo(`select 1 from public.admin_events where entity_id = $1`, [c.productId])).toHaveLength(0)
  })
})

describe('account deletion (P2-5)', () => {
  it('cancels unshipped orders, releases stock and scrubs personal data', async () => {
    const c = await t.createCreator('delstock', { price: 100, stock: 3 })
    const b = await newBuyer()
    await t.sudo(`update public.profiles set phone = '01712345678' where id = $1`, [b])
    await order(b, [{ product_id: c.productId, quantity: 2 }])

    await t.as(user(b), `select public.prepare_account_deletion()`)

    const [profile] = await t.sudo<{ email: string; full_name: string | null; phone: string | null }>(
      `select email, full_name, phone from public.profiles where id = $1`,
      [b],
    )
    expect(profile).toEqual({ email: `deleted+${b}@deleted.invalid`, full_name: null, phone: null })
    expect(await t.sudo(`select status from public.orders where buyer_id = $1`, [b])).toEqual([{ status: 'cancelled' }])
    expect(await t.sudo(`select stock from public.products where id = $1`, [c.productId])).toEqual([{ stock: 3 }])
  })

  it('refuses while a paid order is in progress', async () => {
    const c = await t.createCreator('delpaid', { price: 100, stock: 3 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await pay(o.id, `TX-del-${o.id}`, o.total)
    await expect(t.as(user(b), `select public.prepare_account_deletion()`)).rejects.toThrow(/paid order in progress/)
  })

  it('creators must ship open orders and settle their balance first, then the shop closes', async () => {
    const c = await t.createCreator('delcreator', { price: 1000, stock: 5 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    await expect(t.as(user(c.id), `select public.prepare_account_deletion()`)).rejects.toThrow(/orders to ship/)

    await deliverAll(o.id, c.id) // COD delivered → owes ৳120 commission
    await expect(t.as(user(c.id), `select public.prepare_account_deletion()`)).rejects.toThrow(/not settled/)

    await t.as(
      user(admin),
      `insert into public.payouts (creator_id, amount, method, kind, created_by) values ($1, 120, 'bkash', 'collection', $2)`,
      [c.id, admin],
    )
    await t.as(user(c.id), `select public.prepare_account_deletion()`)
    expect(await t.sudo(`select status from public.creator_profiles where user_id = $1`, [c.id])).toEqual([{ status: 'suspended' }])
    expect(await t.sudo(`select distinct status from public.products where creator_id = $1`, [c.id])).toEqual([{ status: 'archived' }])
    expect(await t.as(anon, `select 1 from public.products where creator_id = $1`, [c.id])).toHaveLength(0)
  })
})

describe('photo descriptions (P2-8)', () => {
  it('creators can describe their photos; descriptions are public', async () => {
    const c = await t.createCreator('alttext')
    await t.as(user(c.id), `update public.products set image_alts = $2 where id = $1`, [c.productId, ['Indigo kantha quilt folded on a chair']])
    expect(await t.as(anon, `select image_alts from public.products where id = $1`, [c.productId])).toEqual([
      { image_alts: ['Indigo kantha quilt folded on a chair'] },
    ])
    await expect(
      t.as(user(c.id), `update public.products set image_alts = $2 where id = $1`, [c.productId, Array(9).fill('x')]),
    ).rejects.toThrow(/check constraint/)
  })
})

describe('rate limiting', () => {
  it('allows up to the limit per window, then blocks; keys are independent', async () => {
    const hit = async (key: string) =>
      (await t.as<{ ok: boolean }>(service, `select public.hit_rate_limit($1, 3, 60) as ok`, [key]))[0]!.ok
    expect([await hit('test:a'), await hit('test:a'), await hit('test:a')]).toEqual([true, true, true])
    expect(await hit('test:a')).toBe(false)
    expect(await hit('test:b')).toBe(true)
  })

  it('is server-only', async () => {
    await expect(t.as(anon, `select public.hit_rate_limit('x', 1, 60)`)).rejects.toThrow(/permission denied/)
    const u = await t.createUser('ratelimit@example.com')
    await expect(t.as(user(u), `select public.hit_rate_limit('x', 1, 60)`)).rejects.toThrow(/permission denied/)
    await expect(t.as(user(u), `select * from public.rate_limits`)).rejects.toThrow(/permission denied/)
  })
})

describe('admin requires two-factor (aal2)', () => {
  it('an admin signed in with only a password has no admin powers', async () => {
    const a = await t.createUser('mfa-admin@example.com')
    await t.makeAdmin(a)
    const c = await t.createCreator('mfacheck', { approve: false })

    // Password-only session (aal1): treated like a normal user.
    await t.as(user(a, 'aal1'), `update public.creator_profiles set status = 'approved' where user_id = $1`, [c.id])
    expect(await t.sudo(`select status from public.creator_profiles where user_id = $1`, [c.id])).toEqual([{ status: 'pending' }])
    await expect(t.as(user(a, 'aal1'), `select * from public.admin_creator_balances()`)).rejects.toThrow(/Not allowed/)
    expect(await t.as(user(a, 'aal1'), `select * from public.payments`)).toHaveLength(0)

    // Two-factor session (aal2): full admin.
    await t.as(user(a, 'aal2'), `update public.creator_profiles set status = 'approved' where user_id = $1`, [c.id])
    expect(await t.sudo(`select status from public.creator_profiles where user_id = $1`, [c.id])).toEqual([{ status: 'approved' }])
  })
})
