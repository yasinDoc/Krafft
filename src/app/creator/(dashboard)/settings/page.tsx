import { PageHeader } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { credentialsKey } from '@/lib/couriers/crypto'
import { siteUrl } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'
import { CourierAccounts } from './courier-accounts'
import { PayoutForm, ShopForm } from './settings-forms'

export const metadata = { title: 'Settings' }

export default async function CreatorSettingsPage() {
  const { id, creator } = await requireCreator()
  const supabase = await createClient()
  const [{ data: payout }, { data: couriers }] = await Promise.all([
    supabase.from('creator_payout_details').select('*').eq('creator_id', id).maybeSingle(),
    supabase.rpc('get_creator_courier_accounts'),
  ])

  return (
    <>
      <PageHeader title="Settings" />
      <ShopForm creator={creator} />
      <PayoutForm details={payout} />
      <CourierAccounts accounts={couriers ?? []} enabled={credentialsKey() !== null} siteUrl={siteUrl()} />
    </>
  )
}
