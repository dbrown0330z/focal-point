'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId, requireClubSlug } from '@/lib/club-context'
import { CHARITIES } from '@/lib/marketing/config'
import { PLANS } from '@/lib/billing/plans'

export async function saveBilling(plan: string, charity?: string): Promise<{ error?: string }> {
  if (!PLANS.some(p => p.id === plan)) return { error: 'Please choose a plan.' }
  if (charity !== undefined && !CHARITIES.some(c => c.id === charity)) return { error: 'Please choose a charity.' }

  const clubId   = await requireClubId()
  const clubSlug = await requireClubSlug()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createServiceClient() as any
  const { error } = await admin
    .from('clubs')
    .update(charity !== undefined ? { plan, charity } : { plan })
    .eq('id', clubId)
  if (error) return { error: (error as { message: string }).message }

  revalidatePath(`/${clubSlug}/admin/billing`)
  return {}
}
