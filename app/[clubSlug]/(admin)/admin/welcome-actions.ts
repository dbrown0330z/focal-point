'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

async function markSeen(column: 'admin_welcome_seen_at' | 'member_welcome_seen_at'): Promise<{ error?: string }> {
  const clubId = await requireClubId()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not signed in' }

  // Column added by migration 20261221000001; types not regenerated yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (createServiceClient().from('club_memberships') as any)
    .update({ [column]: new Date().toISOString() })
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('role', 'admin')

  return error ? { error: error.message } : {}
}

/** Marks the admin welcome modal as seen for the current admin in this club. */
export async function dismissAdminWelcome() { return markSeen('admin_welcome_seen_at') }

/** Marks the member-portal welcome modal as seen for the current admin in this club. */
export async function dismissMemberWelcome() { return markSeen('member_welcome_seen_at') }
