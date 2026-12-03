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
  const bal = balance?.[0] ?? { earned: 0, pending: 0, paid_out: 0, available: 0 }
  const rate = Math.round(Number(viewer.creator.commission_rate) * 100)

  return (
    <>
      <PageHeader
        title="Earnings"
        description={`You keep ${100 - rate}% of each item price. Earnings become available once an item is delivered, and are paid out at least weekly.`}
      />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Available" value={formatTk(bal.available)} hint="Will be in your next payout" />
        <StatCard label="In progress" value={formatTk(bal.pending)} hint="Orders not yet delivered" />
        <StatCard label="Total earned" value={formatTk(bal.earned)} />
        <StatCard label="Paid out" value={formatTk(bal.paid_out)} />
      </div>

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
        <h2 className="border-b border-line p-5 text-xl font-semibold">Payout history</h2>
        {!payouts?.length ? (
          <p className="p-5 text-sm text-muted">No payouts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-left text-xs tracking-wider text-muted uppercase">
                <tr>
                  <th className="p-4 font-medium">Date</th>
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
