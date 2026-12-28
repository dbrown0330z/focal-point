import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { parsePageToggles } from '@/lib/page-toggles-shared'
import NewMemberWelcomeModal from '@/components/layout/NewMemberWelcomeModal'

/**
 * First-visit welcome for members (not admins, who have their own). Opens once, until closed.
 * ?welcome=1 replays it. If the column is missing (migration not applied) the query errors and nothing shows.
 */
export default async function NewMemberWelcomeGate({ clubSlug, clubName, firstName }: { clubSlug: string; clubName: string; firstName: string }) {
  const clubId = await requireClubId()
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return null

  const admin = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: row, error } = await (admin.from('club_memberships') as any)
    .select('role, new_member_welcome_seen_at').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
  if (error || !row || row.role !== 'member') return null

  const { data: settings } = await admin.from('club_settings').select('page_visibility').eq('club_id', clubId).maybeSingle()
  const toggles = parsePageToggles((settings as { page_visibility?: unknown } | null)?.page_visibility)

  return (
    <NewMemberWelcomeModal
      firstName={firstName}
      clubName={clubName}
      clubSlug={clubSlug}
      autoOpen={row.new_member_welcome_seen_at == null}
      showCalendar={toggles.calendar}
      showDirectory={toggles.member_directory}
      showResources={toggles.resources}
    />
  )
}
