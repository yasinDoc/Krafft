import 'server-only'
import { serverEnv, siteUrl } from '@/lib/env'
import { formatTk } from '@/lib/format'
import { site } from '@/lib/site'
import { sendOrderSms } from '@/lib/sms'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Transactional email via Resend's HTTP API. Emails are best-effort: a
 * failure is logged and never breaks the user's action.
 */
async function send(to: string, subject: string, html: string) {
  const env = serverEnv()
  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== 'production') console.info(`[email:dev] to=${to} subject="${subject}"`)
    return
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('[email] send failed', res.status, await res.text().catch(() => ''))
  } catch (err) {
    console.error('[email] send error', err)
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Arial,sans-serif;color:#1a1612">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="font-family:Georgia,serif;font-size:24px;font-weight:bold;margin:0 0 24px">Krafft<span style="color:#c4542b">.</span></p>
    <div style="background:#fff;border:1px solid #e8e2da;border-radius:16px;padding:28px">
      <h1 style="font-family:Georgia,serif;font-size:22px;margin:0 0 16px">${title}</h1>
      ${body}
    </div>
    <p style="color:#6f655b;font-size:12px;margin-top:24px">${esc(site.name)} · ${esc(site.address)} · ${esc(site.supportEmail)}</p>
  </div></body></html>`
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0 0"><a href="${href}" style="background:#c4542b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block">${label}</a></p>`

/** Buyer confirmation + one notification per creator in the order. */
export async function sendOrderEmails(orderId: string) {
  const db = createAdminClient()
  // Claim the send atomically so concurrent callbacks (redirect + IPN) email once.
  const { data: claimed } = await db
    .from('orders')
    .update({ confirmation_sent_at: new Date().toISOString() })
    .eq('id', orderId)
    .is('confirmation_sent_at', null)
    .select('id')
  if (!claimed?.length) return

  // Same once-only claim covers the buyer's SMS.
  await sendOrderSms(orderId, 'confirmed')

  const { data: order } = await db
    .from('orders')
    .select('id, order_number, total, payment_method, shipping_city, buyer:profiles!inner(email, full_name), order_items(product_title, quantity, subtotal, creator_payout, commission_amount, shipping_share, creator_id)')
    .eq('id', orderId)
    .single()
  if (!order) return

  const buyer = order.buyer as unknown as { email: string; full_name: string | null }
  const items = order.order_items as unknown as {
    product_title: string
    quantity: number
    subtotal: number
    creator_payout: number
    commission_amount: number
    shipping_share: number
    creator_id: string
  }[]
  const rows = items
    .map((i) => `<tr><td style="padding:6px 0">${esc(i.product_title)} × ${i.quantity}</td><td style="text-align:right">${formatTk(i.subtotal)}</td></tr>`)
    .join('')

  await send(
    buyer.email,
    `Order ${order.order_number} confirmed`,
    layout(
      `Thank you${buyer.full_name ? `, ${esc(buyer.full_name.split(' ')[0]!)}` : ''}!`,
      `<p>Your order <strong>${order.order_number}</strong> is confirmed. Each creator will ship their pieces directly to you.</p>
       <table style="width:100%;font-size:14px;border-collapse:collapse">${rows}
       <tr><td style="padding-top:12px;border-top:1px solid #e8e2da"><strong>Total</strong></td><td style="text-align:right;padding-top:12px;border-top:1px solid #e8e2da"><strong>${formatTk(order.total)}</strong></td></tr></table>
       <p style="color:#6f655b;font-size:13px">${order.payment_method === 'cod' ? 'Please keep the cash ready for the courier.' : 'Paid online.'}</p>
       ${button(`${siteUrl()}/orders/${order.id}`, 'Track your order')}`,
    ),
  )

  const creatorIds = [...new Set(items.map((i) => i.creator_id))]
  const { data: creators } = await db.from('profiles').select('id, email, full_name').in('id', creatorIds)
  for (const creator of creators ?? []) {
    const mine = items.filter((i) => i.creator_id === creator.id)
    const share = mine.reduce((s, i) => s + Number(i.shipping_share), 0)
    const payout = mine.reduce((s, i) => s + Number(i.creator_payout), 0) + share
    const commission = mine.reduce((s, i) => s + Number(i.commission_amount), 0)
    const collect = mine.reduce((s, i) => s + Number(i.subtotal), 0) + share
    const money =
      order.payment_method === 'cod'
        ? `Cash on delivery: ask your courier to collect <strong>${formatTk(collect)}</strong>. Krafft's commission on this order is ${formatTk(commission)}.`
        : `Paid online. Your earnings after delivery: <strong>${formatTk(payout)}</strong> (including the delivery fee).`
    await send(
      creator.email,
      `New order ${order.order_number} — ${mine.length} item${mine.length === 1 ? '' : 's'}`,
      layout(
        'You have a new order',
        `<p>${mine.map((i) => `${esc(i.product_title)} × ${i.quantity}`).join('<br>')}</p>
         <p>Shipping to ${esc(order.shipping_city)}.</p>
         <p>${money}</p>
         <p style="color:#6f655b;font-size:13px">Please pack and hand it to a courier within 2 days, then add the tracking number.</p>
         ${button(`${siteUrl()}/creator/orders`, 'View order')}`,
      ),
    )
  }
}

export async function sendCreatorStatusEmail(creatorId: string, status: string, note: string | null) {
  const db = createAdminClient()
  const { data: profile } = await db.from('profiles').select('email').eq('id', creatorId).single()
  if (!profile) return
  if (status === 'approved') {
    await send(
      profile.email,
      'Your Krafft shop is live 🎉',
      layout(
        'Welcome to Krafft',
        `<p>Your shop has been approved. Your active listings are now visible to buyers.</p>${button(`${siteUrl()}/creator`, 'Go to your dashboard')}`,
      ),
    )
  } else if (status === 'rejected' || status === 'suspended') {
    await send(
      profile.email,
      `Update on your Krafft shop`,
      layout(
        status === 'rejected' ? 'We couldn’t approve your shop yet' : 'Your shop has been suspended',
        `<p>${note ? esc(note) : 'Please reply to this email or contact support for details.'}</p>`,
      ),
    )
  }
}

/**
 * Buyer update when one item ships or is delivered. Each transition happens at
 * most once (enforced by update_fulfillment), so each email is sent once.
 */
export async function sendFulfillmentEmail(itemId: string, event: 'shipped' | 'delivered') {
  const db = createAdminClient()
  const { data: item } = await db
    .from('order_items')
    .select('product_id, product_title, quantity, courier, tracking_number, order:orders!inner(id, order_number, buyer:profiles!inner(email, full_name)), creator:creator_profiles(shop_name)')
    .eq('id', itemId)
    .maybeSingle()
  if (!item) return

  const order = item.order as unknown as { id: string; order_number: string; buyer: { email: string; full_name: string | null } }
  const shop = (item.creator as unknown as { shop_name: string } | null)?.shop_name ?? 'the maker'
  if (order.buyer.email.endsWith('@deleted.invalid')) return
  const first = order.buyer.full_name?.split(' ')[0]
  const what = `${esc(item.product_title)} × ${item.quantity}`

  if (event === 'shipped') {
    const tracking = item.courier
      ? `<p>Courier: <strong>${esc(item.courier)}</strong>${item.tracking_number ? ` · Tracking: <strong>${esc(item.tracking_number)}</strong>` : ''}</p>`
      : ''
    await send(
      order.buyer.email,
      `Shipped: ${item.product_title} (${order.order_number})`,
      layout(
        `It's on its way${first ? `, ${esc(first)}` : ''}!`,
        `<p>${esc(shop)} has shipped ${what} from order <strong>${order.order_number}</strong>.</p>${tracking}
         ${button(`${siteUrl()}/orders/${order.id}`, 'Track your order')}`,
      ),
    )
  } else {
    await send(
      order.buyer.email,
      `Delivered: ${item.product_title} — how was it?`,
      layout(
        'Delivered — we hope you love it',
        `<p>${what} from ${esc(shop)} has been delivered.</p>
         <p>A short review helps ${esc(shop)} and other buyers. It takes 30 seconds.</p>
         ${button(`${siteUrl()}/orders/${order.id}#reviews`, 'Leave a review')}`,
      ),
    )
  }
}
