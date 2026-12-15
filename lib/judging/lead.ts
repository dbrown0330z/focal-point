import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * With several judges, the first judge added (earliest judge link) is the lead judge.
 * Only the lead judge gives the final awards; other judges score only.
 * With a single judge, that judge is the lead.
 */
export async function getLeadJudge(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  service: SupabaseClient<any, any, any>,
  competitionId: string,
): Promise<{ id: string; name: string } | null> {
  const { data } = await service
    .from('judge_tokens')
    .select('id, judge_name')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(1)
    .maybeSingle()
  return data ? { id: data.id as string, name: (data.judge_name as string) ?? '' } : null
}
