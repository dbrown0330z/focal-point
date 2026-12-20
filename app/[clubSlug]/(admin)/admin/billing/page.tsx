import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import BillingClient from './BillingClient'

export default async function BillingPage() {
  const clubId = await requireClubId()
  // `charity` is not in the generated types until the migration is applied and types are regenerated.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createServiceClient() as any
  const { data: club } = await admin
    .from('clubs')
    .select('plan, charity')
    .eq('id', clubId)
    .single() as { data: { plan: string | null; charity: string | null } | null }

  return <BillingClient initialPlan={club?.plan ?? 'starter'} initialCharity={club?.charity ?? null} />
}
