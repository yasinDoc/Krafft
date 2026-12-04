import Link from 'next/link'
import { StatusBadge, statusLabel } from '@/components/ui/badge'
import { PageHeader, StatCard } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { formatDate, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Earnings' }

export default async function EarningsPage() {
  const viewer = await requireCreator()
  const supabase = await createClient()
  const [{ data: balance }, { data: payouts }, { data: details }] = await Promise.all([
    supabase.rpc('creator_balance'),
    supabase.from('payouts').select('*').eq('creator_id', viewer.id).order('created_at', { ascending: false }).limit(50),
    supabase.from('creator_payout_details').select('method, account_number').eq('creator_id', viewer.id).maybeSingle(),
  ])
  const bal = balance?.[0] ?? { earned: 0, pending: 0, cod_commission_owed: 0, paid_out: 0, collected: 0, available: 0 }
  const available = Number(bal.available)
  const rate = Math.round(Number(viewer.creator.commission_rate) * 100)

  return (
    <>
      <PageHeader
        title="Earnings"
        description={`Krafft's commission is ${rate}% of the item price. You keep the delivery fee for every parcel you ship.`}
      />

      {available < 0 ? (
        <div className="mb-6 rounded-2xl border border-gold/20 bg-gold-soft p-5 text-sm text-gold">
          <p className="text-base font-semibold">You owe Krafft {formatTk(-available)}</p>
          <p className="mt-1">
            This is the {rate}% commission on cash-on-delivery orders: your courier collected the cash, so the commission
            is settled from you. Online sales are netted against it automatically. Send it by bKash/Nagad to Krafft and
            include your shop name — we&apos;ll record it here.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label={available < 0 ? 'You owe Krafft' : 'Available'}
          value={formatTk(Math.abs(available))}
          hint={available < 0 ? 'COD commission' : 'Will be in your next payout'}
        />
        <StatCard label="In progress" value={formatTk(bal.pending)} hint="Online orders not yet delivered" />
        <StatCard label="Online earnings" value={formatTk(bal.earned)} hint="Delivered, incl. delivery fees" />
        <StatCard label="COD commission" value={formatTk(bal.cod_commission_owed)} hint="On delivered cash orders" />
      </div>

      <section className="card mt-6 p-5 text-sm leading-6 text-ink-soft">
        <h2 className="font-sans text-sm font-semibold tracking-wider text-ink uppercase">How the money works</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>Paid online</strong> (bKash, Nagad, card): Krafft receives the payment and pays you the item price
            minus {rate}% plus the delivery fee, once the order is delivered.
          </li>
          <li>
            <strong>Cash on delivery</strong>: your courier collects the full amount for you. You owe Krafft the {rate}%
            commission, which is deducted from your online earnings or settled directly.
          </li>
        </ul>
      </section>

      <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
        {details ? (
          <p>
            Payouts go to your <strong>{statusLabel(details.method)}</strong> account ending{' '}
            <span className="font-mono">{details.account_number.slice(-4)}</span>.
          </p>
        ) : (
          <p className="text-gold">Add your payout details so we can pay you.</p>
        )}
        <Link href="/creator/settings#payouts" className="text-accent hover:underline">
          {details ? 'Change' : 'Add payout details'}
        </Link>
      </div>

      <section className="card mt-6">
        <h2 className="border-b border-line p-5 text-xl font-semibold">Payouts &amp; settlements</h2>
        {!payouts?.length ? (
          <p className="p-5 text-sm text-muted">Nothing yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs tracking-wider text-muted uppercase">
                <tr>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Type</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Method</th>
                  <th className="p-4 font-medium">Reference</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4">{formatDate(p.paid_at ?? p.created_at)}</td>
                    <td className="p-4">{p.kind === 'collection' ? 'You paid Krafft' : 'Krafft paid you'}</td>
                    <td className="p-4 font-medium">{formatTk(p.amount)}</td>
                    <td className="p-4">{statusLabel(p.method)}</td>
                    <td className="p-4 font-mono text-xs">{p.reference ?? '—'}</td>
                    <td className="p-4">
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
