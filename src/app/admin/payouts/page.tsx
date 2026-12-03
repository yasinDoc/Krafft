import { statusLabel } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { formatDate, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { PayoutForm } from './payout-form'

export const metadata = { title: 'Payouts' }

export default async function AdminPayoutsPage() {
  const supabase = await createClient()
  const [{ data: creators }, { data: recent }, { data: allBalances }] = await Promise.all([
    supabase
      .from('creator_profiles')
      .select('user_id, shop_name, username, details:creator_payout_details(method, account_name, account_number, bank_name, branch_name)')
      .in('status', ['approved', 'suspended'])
      .order('shop_name'),
    supabase
      .from('payouts')
      .select('id, amount, method, reference, paid_at, created_at, creator:creator_profiles(shop_name)')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase.rpc('admin_creator_balances'),
  ])

  const byCreator = new Map((allBalances ?? []).map((b) => [b.creator_id, b]))
  const balances = (creators ?? []).map((c) => ({
    creator: c,
    balance: byCreator.get(c.user_id) ?? { earned: 0, pending: 0, paid_out: 0, available: 0 },
  }))
  const owed = balances.filter((b) => Number(b.balance.available) > 0).sort((a, b) => Number(b.balance.available) - Number(a.balance.available))

  return (
    <>
      <PageHeader
        title="Payouts"
        description="Send the money by bKash/Nagad/bank first, then record it here with the transaction ID."
      />
      {owed.length === 0 ? (
        <EmptyState title="Nothing owed right now" description="Balances appear here once items are delivered." />
      ) : (
        <ul className="space-y-4">
          {owed.map(({ creator, balance }) => {
            const d = (Array.isArray(creator.details) ? creator.details[0] : creator.details) as
              | { method: string; account_name: string; account_number: string; bank_name: string | null; branch_name: string | null }
              | null
              | undefined
            return (
              <li key={creator.user_id} className="card grid gap-5 p-5 lg:grid-cols-[1fr_420px]">
                <div className="text-sm">
                  <p className="text-xl font-semibold">{creator.shop_name}</p>
                  <p className="mt-1">
                    Available: <strong>{formatTk(balance.available)}</strong>{' '}
                    <span className="text-muted">
                      · in progress {formatTk(balance.pending)} · paid {formatTk(balance.paid_out)}
                    </span>
                  </p>
                  {d ? (
                    <p className="mt-3 rounded-xl bg-paper p-3">
                      {statusLabel(d.method)} · {d.account_name} · <span className="font-mono">{d.account_number}</span>
                      {d.bank_name && ` · ${d.bank_name}${d.branch_name ? `, ${d.branch_name}` : ''}`}
                    </p>
                  ) : (
                    <p className="mt-3 text-gold">No payout details yet — ask the creator to add them.</p>
                  )}
                </div>
                <PayoutForm creatorId={creator.user_id} available={Number(balance.available)} method={d?.method ?? 'bkash'} />
              </li>
            )
          })}
        </ul>
      )}

      <section className="card mt-10">
        <h2 className="border-b border-line p-5 text-xl font-semibold">Recent payouts</h2>
        {!recent?.length ? (
          <p className="p-5 text-sm text-muted">None yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {recent.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 p-4">
                <span>
                  {(p.creator as unknown as { shop_name: string } | null)?.shop_name} · {statusLabel(p.method)}{' '}
                  <span className="font-mono text-xs text-muted">{p.reference}</span>
                </span>
                <span>
                  {formatTk(p.amount)} <span className="text-muted">· {formatDate(p.paid_at ?? p.created_at)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
