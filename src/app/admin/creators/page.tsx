import Link from 'next/link'
import { StatusBadge } from '@/components/ui/badge'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { cn } from '@/components/ui/utils'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { CreatorReviewForm } from './review-form'

export const metadata = { title: 'Creators' }

const FILTERS = ['pending', 'approved', 'rejected', 'suspended'] as const

export default async function AdminCreatorsPage({ searchParams }: PageProps<'/admin/creators'>) {
  const { status: raw } = await searchParams
  const status = FILTERS.find((f) => f === raw) ?? 'pending'
  const supabase = await createClient()
  const { data: creators, error } = await supabase
    .from('creator_profiles')
    .select('*, profile:profiles!inner(email, full_name, phone)')
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .limit(100)
  if (error) throw error

  const ids = (creators ?? []).map((c) => c.user_id)
  const { data: products } = ids.length
    ? await supabase.from('products').select('creator_id, status').in('creator_id', ids)
    : { data: [] }

  return (
    <>
      <PageHeader title="Creators" />
      <nav className="mb-6 flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/creators?status=${f}`}
            className={cn('rounded-full border px-4 py-1.5 text-sm capitalize', f === status ? 'border-ink bg-ink text-cream' : 'border-line bg-white')}
          >
            {f}
          </Link>
        ))}
      </nav>
      {!creators?.length ? (
        <EmptyState title={`No ${status} shops`} />
      ) : (
        <ul className="space-y-4">
          {creators.map((c) => {
            const profile = c.profile as unknown as { email: string; full_name: string | null; phone: string | null }
            const mine = (products ?? []).filter((p) => p.creator_id === c.user_id)
            return (
              <li key={c.user_id} className="card grid gap-6 p-5 lg:grid-cols-[1fr_360px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold">{c.shop_name}</h2>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-sm text-muted">
                    @{c.username} · {profile.full_name} · {profile.email}
                    {profile.phone && ` · ${profile.phone}`}
                  </p>
                  <p className="text-sm text-muted">
                    Joined {formatDate(c.created_at)} · {c.location ?? 'No location'} · {mine.length} products (
                    {mine.filter((p) => p.status === 'active').length} active)
                  </p>
                  {c.bio && <p className="mt-3 text-sm whitespace-pre-line text-ink-soft">{c.bio}</p>}
                  {c.status === 'approved' && (
                    <Link href={`/shop/${c.username}`} className="mt-3 inline-block text-sm text-accent hover:underline">
                      View shop →
                    </Link>
                  )}
                </div>
                <CreatorReviewForm
                  creatorId={c.user_id}
                  status={c.status}
                  commissionRate={Number(c.commission_rate)}
                  note={c.review_note}
                />
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
