import { PageHeader } from '@/components/ui/misc'
import { requireCreator } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PayoutForm, ShopForm } from './settings-forms'

export const metadata = { title: 'Settings' }

export default async function CreatorSettingsPage() {
  const { id, creator } = await requireCreator()
  const supabase = await createClient()
  const { data: payout } = await supabase.from('creator_payout_details').select('*').eq('creator_id', id).maybeSingle()

  return (
    <>
      <PageHeader title="Settings" />
      <ShopForm creator={creator} />
      <PayoutForm details={payout} />
    </>
  )
}
