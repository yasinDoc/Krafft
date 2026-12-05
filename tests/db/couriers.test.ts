/**
 * Courier booking (docs/features/COURIER_BOOKING.md §3, §9): one parcel per shop
 * per order, COD amount computed by the database, idempotent status updates, and
 * only server code (service role) can book or apply courier statuses.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { anon, createDb, service, SHIPPING, user, type Db } from './harness'

let t: Db

beforeAll(async () => {
  t = await createDb()
}, 60_000)

let seq = 0
const newBuyer = () => t.createUser(`cbuyer${++seq}@example.com`, `Courier Buyer ${seq}`)

async function order(buyerId: string, items: { product_id: string; quantity: number }[], method = 'cod') {
  const [o] = await t.as<{ id: string; total: string; order_number: string }>(
    user(buyerId),
    `select * from public.place_order($1::jsonb, $2::jsonb, $3::public.payment_method)`,
    [JSON.stringify(items), JSON.stringify(SHIPPING), method],
  )
  return o!
}

async function connect(creatorId: string, courier = 'steadfast') {
  await t.sudo(
    `insert into public.creator_courier_accounts (creator_id, courier, credentials, label, webhook_secret)
     values ($1, $2, 'v1:ciphertext', 'Steadfast (…abcd)', $3)`,
    [creatorId, courier, `${creatorId.replace(/-/g, '')}${courier}`.padEnd(40, 'x')],
  )
}

async function begin(orderId: string, creatorId: string, courier = 'steadfast') {
  const [row] = await t.as<{ shipment_id: string; cod_amount: string; item_count: number; order_number: string }>(
    service,
    `select * from public.begin_shipment($1, $2, $3)`,
    [orderId, creatorId, courier],
  )
  return row!
}

async function record(shipmentId: string, consignment: string) {
  const [row] = await t.as<{ consignment_id: string; status: string }>(
    service,
    `select * from public.record_shipment($1, $2, 'TRK-' || $2, 'in_review', 'booked', null, '{"ok":true}')`,
    [shipmentId, consignment],
  )
  return row!
}

const apply = (consignment: string, status: string, raw = status, courier = 'steadfast') =>
  t.as<{ shipment_id: string; status: string; changed: boolean; delivered_items: string[] }>(
    service,
    `select * from public.apply_courier_status($1, $2, $3, $4, '{}')`,
    [courier, consignment, raw, status],
  )

const items = (orderId: string) =>
  t.sudo<{ creator_id: string; fulfillment_status: string; courier: string | null; tracking_number: string | null }>(
    `select creator_id, fulfillment_status, courier, tracking_number from public.order_items where order_id = $1`,
    [orderId],
  )

describe('booking a parcel', () => {
  it('computes COD = item subtotals + delivery share, and books one parcel for all the shop’s items', async () => {
    const c = await t.createCreator('cbook', { price: 500, stock: 10 })
    const [second] = await t.as<{ id: string }>(
      user(c.id),
      `insert into public.products (creator_id, title, price, category, images, stock, status)
       select creator_id, 'second item', 300, category, images, 5, 'active' from public.products where id = $1 returning id`,
      [c.productId],
    )
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [
      { product_id: c.productId, quantity: 2 },
      { product_id: second!.id, quantity: 1 },
    ])

    const booking = await begin(o.id, c.id)
    expect(booking).toMatchObject({ cod_amount: '1370.00', item_count: 2, order_number: o.order_number }) // 1000 + 300 + 70
    expect(Number(booking.cod_amount)).toBe(Number(o.total))

    const shipment = await record(booking.shipment_id, '1424107')
    expect(shipment).toMatchObject({ consignment_id: '1424107', status: 'booked' })
    expect(await items(o.id)).toEqual([
      expect.objectContaining({ fulfillment_status: 'shipped', courier: 'Steadfast', tracking_number: 'TRK-1424107' }),
      expect.objectContaining({ fulfillment_status: 'shipped', courier: 'Steadfast', tracking_number: 'TRK-1424107' }),
    ])
  })

  it('collects nothing for orders paid online', async () => {
    const c = await t.createCreator('cprepaid', { price: 800 })
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }], 'sslcommerz')
    await t.as(service, `select public.start_payment($1, $2)`, [o.id, `TX-${o.id}`])
    await t.as(service, `select public.confirm_payment($1, 'val', $2::numeric, 'bkash', '{}')`, [`TX-${o.id}`, o.total])
    expect(await begin(o.id, c.id)).toMatchObject({ cod_amount: '0.00', item_count: 1 })
  })

  it('only moves the booking shop’s items in a multi-shop order', async () => {
    const a = await t.createCreator('cshopa', { price: 400 })
    const z = await t.createCreator('cshopz', { price: 600 })
    await connect(a.id)
    const b = await newBuyer()
    const o = await order(b, [
      { product_id: a.productId, quantity: 1 },
      { product_id: z.productId, quantity: 1 },
    ])
    const booking = await begin(o.id, a.id)
    expect(booking.cod_amount).toBe('470.00') // a's item + a's own delivery share only
    await record(booking.shipment_id, 'MULTI-1')
    const rows = await items(o.id)
    expect(rows.find((r) => r.creator_id === a.id)?.fulfillment_status).toBe('shipped')
    expect(rows.find((r) => r.creator_id === z.id)?.fulfillment_status).toBe('processing')
  })

  it('refuses a second booking for the same shop and order, but frees the slot if the courier call failed', async () => {
    const c = await t.createCreator('ctwice', { price: 500 })
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])

    const first = await begin(o.id, c.id)
    await expect(begin(o.id, c.id)).rejects.toThrow(/being booked already/)
    await t.as(service, `select public.cancel_shipment_booking($1)`, [first.shipment_id])

    const retry = await begin(o.id, c.id)
    await record(retry.shipment_id, 'TWICE-1')
    await expect(begin(o.id, c.id)).rejects.toThrow(/already booked/)
    // A booked parcel can't be released.
    await t.as(service, `select public.cancel_shipment_booking($1)`, [retry.shipment_id])
    expect(await t.sudo(`select 1 from public.shipments where id = $1`, [retry.shipment_id])).toHaveLength(1)
  })

  it('needs a connected account, the creator’s own items, and a confirmed order', async () => {
    const c = await t.createCreator('crules', { price: 500 })
    const other = await t.createCreator('cother', { price: 500 })
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    await expect(begin(o.id, c.id)).rejects.toThrow(/Connect your courier account/)
    await connect(other.id)
    await expect(begin(o.id, other.id)).rejects.toThrow(/Order not found/)

    await connect(c.id)
    await t.as(user(b), `select public.cancel_order($1)`, [o.id])
    await expect(begin(o.id, c.id)).rejects.toThrow(/not ready for fulfilment/)
  })

  it('a booked order can no longer be cancelled by the buyer', async () => {
    const c = await t.createCreator('cnocancel', { price: 500 })
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    await begin(o.id, c.id) // even while the courier call is in flight
    await expect(t.as(user(b), `select public.cancel_order($1)`, [o.id])).rejects.toThrow(/already shipped/)
  })
})

describe('courier status updates', () => {
  async function booked(username: string) {
    const c = await t.createCreator(username, { price: 1000 })
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    const booking = await begin(o.id, c.id)
    const consignment = `CN-${username}`
    await record(booking.shipment_id, consignment)
    return { c, b, o, consignment }
  }

  it('delivered completes the order and makes the COD commission owed; repeats are no-ops', async () => {
    const { c, o, consignment } = await booked('cdeliver')

    const [transit] = await apply(consignment, 'in_transit', 'hold')
    expect(transit).toMatchObject({ status: 'in_transit', changed: true, delivered_items: [] })

    const [delivered] = await apply(consignment, 'delivered')
    expect(delivered).toMatchObject({ status: 'delivered', changed: true })
    expect(delivered!.delivered_items).toHaveLength(1)
    expect(await items(o.id)).toEqual([expect.objectContaining({ fulfillment_status: 'delivered' })])
    const [ord] = await t.sudo(`select status, payment_status from public.orders where id = $1`, [o.id])
    expect(ord).toEqual({ status: 'completed', payment_status: 'paid' })
    const [bal] = await t.as(user(c.id), `select cod_commission_owed from public.creator_balance()`)
    expect(bal).toEqual({ cod_commission_owed: '120.00' }) // 12% of 1000

    // The same webhook again, or a late out-of-order update, changes nothing.
    const [again] = await apply(consignment, 'delivered')
    expect(again).toMatchObject({ status: 'delivered', changed: false, delivered_items: [] })
    const [late] = await apply(consignment, 'in_transit')
    expect(late).toMatchObject({ status: 'delivered', changed: false })
    const [bal2] = await t.as(user(c.id), `select cod_commission_owed from public.creator_balance()`)
    expect(bal2).toEqual({ cod_commission_owed: '120.00' })
  })

  it('returns and cancellations are recorded, not acted on; unknown statuses keep the last known one', async () => {
    const { o, consignment } = await booked('creturn')
    await apply(consignment, 'in_transit')
    const [unknown] = await apply(consignment, 'unknown', 'Some_New_Status')
    expect(unknown).toMatchObject({ status: 'in_transit', changed: false })
    const [returned] = await apply(consignment, 'returned', 'Return')
    expect(returned).toMatchObject({ status: 'returned', changed: true, delivered_items: [] })
    expect(await items(o.id)).toEqual([expect.objectContaining({ fulfillment_status: 'shipped' })])
    const [ship] = await t.sudo(`select courier_status from public.shipments where consignment_id = $1`, [consignment])
    expect(ship).toEqual({ courier_status: 'Return' })
  })

  it('ignores consignments Krafft did not book, and matches on courier too', async () => {
    const { consignment } = await booked('cforeign')
    expect(await apply('NOT-OURS', 'delivered')).toEqual([])
    expect(await apply(consignment, 'delivered', 'Delivered', 'pathao')).toEqual([])
  })
})

describe('permissions', () => {
  it('browsers cannot book, record or apply statuses', async () => {
    const c = await t.createCreator('cperm', { price: 500 })
    await connect(c.id)
    const b = await newBuyer()
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    for (const actor of [user(c.id), user(b), anon]) {
      await expect(t.as(actor, `select * from public.begin_shipment($1, $2, 'steadfast')`, [o.id, c.id])).rejects.toThrow(
        /permission denied/,
      )
      await expect(t.as(actor, `select * from public.apply_courier_status('steadfast', 'x', 'delivered', 'delivered', '{}')`)).rejects.toThrow(
        /permission denied/,
      )
      await expect(
        t.as(actor, `select * from public.record_shipment(gen_random_uuid(), 'x', null, null, 'booked', null, null)`),
      ).rejects.toThrow(/permission denied/)
    }
  })

  it('courier logins are never readable from the browser; creators only see their own connection summary', async () => {
    const c = await t.createCreator('csecret', { price: 500 })
    const other = await t.createCreator('csecret2', { price: 500 })
    await connect(c.id)
    await expect(t.as(user(c.id), `select credentials from public.creator_courier_accounts`)).rejects.toThrow(/permission denied/)
    const mine = await t.as(user(c.id), `select * from public.get_creator_courier_accounts()`)
    expect(mine).toEqual([expect.objectContaining({ courier: 'steadfast', label: 'Steadfast (…abcd)' })])
    expect(mine[0]).not.toHaveProperty('credentials')
    expect(await t.as(user(other.id), `select * from public.get_creator_courier_accounts()`)).toEqual([])
  })

  it('shipments are visible to the shop, the buyer and admins only, without the raw payload', async () => {
    const c = await t.createCreator('cvis', { price: 500 })
    await connect(c.id)
    const b = await newBuyer()
    const stranger = await newBuyer()
    const admin = await t.createUser('courier-admin@example.com')
    await t.makeAdmin(admin)
    const o = await order(b, [{ product_id: c.productId, quantity: 1 }])
    await record((await begin(o.id, c.id)).shipment_id, 'VIS-1')

    const cols = `select consignment_id, tracking_code, status from public.shipments where order_id = $1`
    for (const who of [c.id, b, admin]) {
      expect(await t.as(user(who), cols, [o.id])).toEqual([{ consignment_id: 'VIS-1', tracking_code: 'TRK-VIS-1', status: 'booked' }])
    }
    expect(await t.as(user(stranger), cols, [o.id])).toEqual([])
    expect(await t.as(user(admin, 'aal1'), cols, [o.id])).toEqual([])
    await expect(t.as(user(c.id), `select raw from public.shipments`)).rejects.toThrow(/permission denied/)
    await expect(t.as(user(c.id), `update public.shipments set status = 'delivered'`)).rejects.toThrow(/permission denied/)
  })
})
