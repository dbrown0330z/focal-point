import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId, getClubContext } from '@/lib/club-context'
import MemberWelcomeModal from '@/components/layout/MemberWelcomeModal'

/**
 * Member-portal welcome for admins: opens once automatically while the site
 * isn't activated yet, and on demand with ?welcome=1.
 * If the column is missing (migration not applied) the query errors and nothing shows.
 */
export default async function MemberWelcomeGate({ clubSlug, draft }: { clubSlug: string; draft: boolean }) {
  const clubId = await requireClubId()
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return null

  const admin = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: row, error } = await (admin.from('club_memberships') as any)
    .select('role, member_welcome_seen_at').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
  if (error || !row || row.role !== 'admin') return null
  const autoOpen = draft && row.member_welcome_seen_at == null

  const { data: me } = await admin.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
  const name = me?.display_name?.trim().split(' ')[0] || 'there'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: cs } = await (admin as any).from('club_settings').select('club_name').eq('club_id', clubId).maybeSingle()
  const clubName = (cs?.club_name as string | undefined)?.trim() || (await getClubContext())?.clubName || 'your club'
  return <MemberWelcomeModal name={name} clubName={clubName} clubSlug={clubSlug} autoOpen={autoOpen} />
}
