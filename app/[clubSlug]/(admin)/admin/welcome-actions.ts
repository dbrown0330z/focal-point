'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

/** Marks the admin welcome modal as seen for the current admin in this club. */
export async function dismissAdminWelcome(): Promise<{ error?: string }> {
  const clubId = await requireClubId()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not signed in' }

  // Column added by migration 20261221000001; types not regenerated yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (createServiceClient().from('club_memberships') as any)
    .update({ admin_welcome_seen_at: new Date().toISOString() })
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('role', 'admin')

  return error ? { error: error.message } : {}
}
