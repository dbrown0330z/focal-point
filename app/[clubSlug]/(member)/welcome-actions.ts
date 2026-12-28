'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

/** Marks the new-member welcome card as seen for the current member in this club. */
export async function dismissNewMemberWelcome(): Promise<{ error?: string }> {
  const clubId = await requireClubId()
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return { error: 'Not signed in' }

  // Column added by migration 20261228000001; types not regenerated yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (createServiceClient().from('club_memberships') as any)
    .update({ new_member_welcome_seen_at: new Date().toISOString() })
    .eq('club_id', clubId)
    .eq('user_id', user.id)

  return error ? { error: error.message } : {}
}
