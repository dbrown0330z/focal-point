import type { SupabaseClient } from '@supabase/supabase-js'

// When a competition judges by skill level, a member must have a level assigned before entering.
// Returns an error message to show the member, or null if they may enter.
// Tolerates the uses_levels column not existing yet (migration 20261214000010).
export async function checkMemberLevel(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: SupabaseClient<any, any, any>,
  competitionId: string,
  userId: string,
): Promise<string | null> {
  const { data: comp, error } = await db
    .from('competitions')
    .select('uses_levels, club_id')
    .eq('id', competitionId)
    .single()
  if (error || !comp?.uses_levels) return null

  const { data: membership } = await db
    .from('club_memberships')
    .select('membership_class')
    .eq('club_id', comp.club_id)
    .eq('user_id', userId)
    .maybeSingle()

  return membership?.membership_class
    ? null
    : 'This competition is judged by skill level. Ask a club admin to set your level, then try again.'
}
