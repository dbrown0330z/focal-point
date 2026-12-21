import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import MemberWelcomeModal from '@/components/layout/MemberWelcomeModal'

/**
 * Shows the one-time member-portal welcome to an admin previewing a site that
 * isn't activated yet. Render only where the draft preview banner renders.
 * If the column is missing (migration not applied) the query errors and nothing shows.
 */
export default async function MemberWelcomeGate({ clubSlug }: { clubSlug: string }) {
  const clubId = await requireClubId()
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return null

  const admin = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: row, error } = await (admin.from('club_memberships') as any)
    .select('role, member_welcome_seen_at').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
  if (error || !row || row.role !== 'admin' || row.member_welcome_seen_at != null) return null

  const { data: me } = await admin.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
  const name = me?.display_name?.trim().split(' ')[0] || 'there'
  return <MemberWelcomeModal name={name} clubSlug={clubSlug} />
}
