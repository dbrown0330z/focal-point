import { requireClubId } from '@/lib/club-context'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import ComposeClient from './ComposeClient'

export default async function ComposePage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string }>
}) {
  const supabase = await createClient()
  const admin = createServiceClient()
  const params = await searchParams

  const clubId = await requireClubId()
  const { data: memberships } = await admin
    .from('club_memberships')
    .select('user_id, membership_status')
    .eq('club_id', clubId)
    .not('membership_status', 'is', null)
  const statusById = new Map((memberships ?? []).map(m => [m.user_id as string, m.membership_status as string]))

  const [{ data: profileRows }, { data: settings }] = await Promise.all([
    admin
      .from('profiles')
      .select('id, display_name, first_name, last_name')
      .in('id', [...statusById.keys()])
      .order('display_name'),
    admin
      .from('club_settings')
      .select('club_name, from_email')
      .eq('club_id', clubId)
      .single(),
  ])
  const members = (profileRows ?? []).map(p => ({ ...p, membership_status: statusById.get(p.id) ?? null }))

  const clubName  = settings?.club_name?.trim() || 'Your Club'
  const rawFrom   = settings?.from_email?.trim()
  const appDomain = process.env.NEXT_PUBLIC_APP_DOMAIN ?? 'focalpointhq.com'
  const fromAddress = rawFrom
    ? `${clubName} <${rawFrom}>`
    : `${clubName} <notifications@${appDomain}>`

  return (
    <ComposeClient
      members={members ?? []}
      fromAddress={fromAddress}
      clubName={clubName}
      initialRecipientId={params.to}
    />
  )
}
