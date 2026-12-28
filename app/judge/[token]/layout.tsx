import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { Metadata } from 'next'
import JudgeTopbar from './JudgeTopbar'
import { AppFooter } from '@/components/layout/AppFooter'

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params
  const service = createServiceClient()
  const { data: jt } = await service.from('judge_tokens').select('competitions(club_id)').eq('token', token).single()
  const clubId = (jt?.competitions as unknown as { club_id: string | null } | null)?.club_id
  const { data: club } = clubId
    ? await service.from('club_settings').select('club_name').eq('club_id', clubId).maybeSingle()
    : { data: null }
  return { title: `${club?.club_name ?? 'Focal Point'} - Judging Portal` }
}

export default async function JudgeLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  // club_settings is publicly readable — anon client is fine.
  // judge_tokens requires service role because we removed the public-read RLS
  // policy (tokens should never be enumerable by unauthenticated callers).
  const supabase = await createClient()
  const service  = createServiceClient()

  const { data: judgeToken } = await service.from('judge_tokens')
    .select('judge_name, competitions(title, club_id)')
    .eq('token', token)
    .single()
  // Club name comes from the judge's own club, never another club's settings
  const jtClub = (judgeToken?.competitions as unknown as { club_id: string | null } | null)?.club_id
  const { data: club } = jtClub
    ? await supabase.from('club_settings').select('club_name').eq('club_id', jtClub).maybeSingle()
    : { data: null }

  const competition = judgeToken?.competitions as unknown as { title: string } | null

  return (
    <div
      className="min-h-screen"
      style={{
        background: 'var(--surface-0)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-body)',
      }}
    >
      <JudgeTopbar
        clubName={club?.club_name ?? ''}
        judgeName={judgeToken?.judge_name ?? null}
        competitionTitle={competition?.title ?? null}
      />
      <main>{children}</main>
      <AppFooter variant="judge" />
    </div>
  )
}
