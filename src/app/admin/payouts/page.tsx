import { statusLabel } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { formatDate, formatTk } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import type { CreatorBalance } from '@/types/database'
import { PayoutForm } from './payout-form'

export const metadata = { title: 'Payouts' }

type Details = {
  method: string
  account_name: string
  account_number: string
  bank_name: string | null
  branch_name: string | null
}

const ZERO: Omit<CreatorBalance, 'creator_id'> = {
  earned: 0,
  pending: 0,
  cod_commission_owed: 0,
  paid_out: 0,
  collected: 0,
  available: 0,
}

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
      .select('id, amount, kind, method, reference, paid_at, created_at, creator:creator_profiles(shop_name)')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase.rpc('admin_creator_balances'),
  ])

  const byCreator = new Map((allBalances ?? []).map((b) => [b.creator_id, b]))
  const rows = (creators ?? []).map((c) => ({ creator: c, balance: byCreator.get(c.user_id) ?? ZERO }))
  const toPay = rows.filter((r) => Number(r.balance.available) > 0).sort((a, b) => Number(b.balance.available) - Number(a.balance.available))
  const toCollect = rows.filter((r) => Number(r.balance.available) < 0).sort((a, b) => Number(a.balance.available) - Number(b.balance.available))

  return (
    <>
      <PageHeader
        title="Payouts"
        description="Online sales are collected by Krafft and paid out to creators. Cash-on-delivery cash goes to the creator's courier, so creators owe Krafft the commission on those."
      />

      <h2 className="mb-3 text-xl font-semibold">Krafft owes creators</h2>
      {toPay.length === 0 ? (
        <EmptyState title="Nothing to pay out right now" description="Online sales appear here once delivered." />
      ) : (
        <ul className="space-y-4">
          {toPay.map(({ creator, balance }) => {
            const d = (Array.isArray(creator.details) ? creator.details[0] : creator.details) as Details | null | undefined
            return (
              <li key={creator.user_id} className="card grid gap-5 p-5 lg:grid-cols-[1fr_420px]">
                <div className="text-sm">
                  <p className="text-xl font-semibold">{creator.shop_name}</p>
                  <p className="mt-1">
                    Owed: <strong>{formatTk(balance.available)}</strong>{' '}
                    <span className="text-muted">
                      · online earned {formatTk(balance.earned)} · COD commission −{formatTk(balance.cod_commission_owed)} · paid{' '}
                      {formatTk(balance.paid_out)} · in progress {formatTk(balance.pending)}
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
                <PayoutForm kind="payout" creatorId={creator.user_id} max={Number(balance.available)} method={d?.method ?? 'bkash'} />
              </li>
            )
          })}
        </ul>
      )}

      <h2 className="mt-10 mb-3 text-xl font-semibold">Creators owe Krafft (COD commission)</h2>
      {toCollect.length === 0 ? (
        <EmptyState title="Nothing to collect" description="Commission on delivered cash-on-delivery orders appears here." />
      ) : (
        <ul className="space-y-4">
          {toCollect.map(({ creator, balance }) => (
            <li key={creator.user_id} className="card grid gap-5 p-5 lg:grid-cols-[1fr_420px]">
              <div className="text-sm">
                <p className="text-xl font-semibold">{creator.shop_name}</p>
                <p className="mt-1">
                  Owes: <strong className="text-danger">{formatTk(-Number(balance.available))}</strong>{' '}
                  <span className="text-muted">
                    · COD commission {formatTk(balance.cod_commission_owed)} · already collected {formatTk(balance.collected)} · online
                    earnings offset {formatTk(balance.earned)}
                  </span>
                </p>
                <p className="mt-3 text-muted">
                  Ask the creator to send it by bKash/Nagad/bank, then record it here with their transaction ID.
                </p>
              </div>
              <PayoutForm kind="collection" creatorId={creator.user_id} max={-Number(balance.available)} method="bkash" />
            </li>
          ))}
        </ul>
      )}

      <section className="card mt-10">
        <h2 className="border-b border-line p-5 text-xl font-semibold">Recent payouts &amp; collections</h2>
        {!recent?.length ? (
          <p className="p-5 text-sm text-muted">None yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {recent.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 p-4">
                <span>
                  <span className={p.kind === 'collection' ? 'text-sage' : ''}>{p.kind === 'collection' ? 'Collected from' : 'Paid to'}</span>{' '}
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
