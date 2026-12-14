'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'

export async function resetJudging(token: string): Promise<void> {
  const service = createServiceClient()

  const { data: judgeToken } = await service
    .from('judge_tokens')
    .select('id')
    .eq('token', token)
    .single()

  if (!judgeToken) return

  // Wipe all scores, award completions, and submitted flag for this judge
  await Promise.all([
    service.from('scores').delete().eq('judge_token_id', judgeToken.id),
    service.from('judge_category_awards').delete().eq('judge_token_id', judgeToken.id),
    service.from('judge_tokens').update({ submitted_at: null }).eq('id', judgeToken.id),
  ])

  revalidatePath(`/judge/${token}/landing`)
}

export async function submitScores(token: string): Promise<void> {
  const service = createServiceClient()

  const { data: judgeToken } = await service
    .from('judge_tokens')
    .select('id, competition_id, competitions(status)')
    .eq('token', token)
    .single()

  const competition = judgeToken?.competitions as unknown as { status: string } | null
  if (!judgeToken || competition?.status !== 'judging') {
    redirect(`/judge/${token}/expired`)
  }
  await service
    .from('judge_tokens')
    .update({ submitted_at: new Date().toISOString() })
    .eq('id', judgeToken.id)

  // Round 1 of a two-round competition: the admin picks finalists next, so judging stays open.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: rounds } = await (service as any)
    .from('competitions').select('judging_rounds, current_round').eq('id', judgeToken.competition_id).maybeSingle()
  const awaitingFinals = !!rounds && rounds.judging_rounds === 2 && rounds.current_round === 1
  if (!awaitingFinals) {
    await service
      .from('competitions')
      .update({ status: 'results_pending' })
      .eq('id', judgeToken.competition_id)
  }

  revalidatePath(`/judge/${token}/landing`)
  revalidatePath(`/admin/competitions/${judgeToken.competition_id}`)
  revalidatePath('/admin/competitions')
  revalidatePath('/competitions')
}
