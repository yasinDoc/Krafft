import { NextResponse, type NextRequest } from 'next/server'
import { siteUrl } from '@/lib/env'
import { handlePaymentCallback } from '@/lib/payments'

export const dynamic = 'force-dynamic'

const KINDS = ['success', 'fail', 'cancel', 'ipn'] as const
type Kind = (typeof KINDS)[number]

/**
 * SSLCommerz posts here:
 *  - success / fail / cancel: the buyer's browser, then we redirect them to their order
 *  - ipn: server-to-server notification (the reliable one)
 * Results are validated against SSLCommerz before anything changes.
 */
export async function POST(request: NextRequest, ctx: RouteContext<'/api/payments/sslcommerz/[result]'>) {
  const { result } = await ctx.params
  if (!KINDS.includes(result as Kind)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const kind = result as Kind

  let form: Record<string, string> = {}
  try {
    const data = await request.formData()
    form = Object.fromEntries([...data.entries()].map(([k, v]) => [k, String(v)]))
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  let outcome
  try {
    outcome = await handlePaymentCallback(kind, form)
  } catch (err) {
    console.error('[sslcommerz] callback error', kind, err)
    if (kind === 'ipn') return NextResponse.json({ error: 'Internal error' }, { status: 500 }) // gateway retries
    return NextResponse.redirect(`${siteUrl()}/orders`, 303)
  }

  if (kind === 'ipn') return NextResponse.json({ received: true })

  const target = outcome.orderId ? `/orders/${outcome.orderId}?payment=${outcome.status}` : '/orders'
  // 303 turns the gateway's POST into a GET for the buyer's browser.
  return NextResponse.redirect(`${siteUrl()}${target}`, 303)
}

// A buyer may also land here via GET (e.g. back button) — send them to their orders.
export function GET() {
  return NextResponse.redirect(`${siteUrl()}/orders`, 303)
}
