import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import BillingClient from './BillingClient'

export default async function BillingPage() {
  const clubId = await requireClubId()
  const { data: club } = await createServiceClient()
    .from('clubs')
    .select('plan, charity')
    .eq('id', clubId)
    .single()

  return <BillingClient initialPlan={club?.plan ?? 'starter'} initialCharity={club?.charity ?? null} />
}
