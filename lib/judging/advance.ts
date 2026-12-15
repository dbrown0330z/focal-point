// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any
import { aggregateScores } from '@/lib/judging/aggregate'

/**
 * Pick finalists (top `finalists_per_category` per category, ties included), keep round-1 scores in
 * scores.round1_score, clear live scores for re-scoring and re-open every judge token.
 * `opts.status` is the competition status afterwards: 'judging' opens round 2 now,
 * 'judging_on_hold' holds it until the scheduled round 2 open date.
 * `clubId` is checked when given (admin action); the scheduled job passes null.
 */
export async function advanceCompetitionToFinals(
  db: Db, competitionId: string, clubId: string | null, opts: { status: 'judging' | 'judging_on_hold' },
): Promise<{ error?: string; finalists?: number }> {
  const { data: comp } = await db.from('competitions')
    .select('id, club_id, status, score_aggregation, number_of_judges, judging_rounds, current_round, finalists_per_category')
    .eq('id', competitionId).maybeSingle()
  if (comp && clubId && comp.club_id !== clubId) return { error: 'Competition not found' }
  if (!comp) return { error: 'Competition not found' }
  if (comp.judging_rounds !== 2 || comp.current_round !== 1) return { error: 'This competition is not waiting to advance to finals.' }
  if (!['judging', 'results_pending'].includes(comp.status)) return { error: 'Judging must be under way to pick finalists.' }

  const { data: subs } = await db.from('submissions')
    .select('id, category_id, scores(id, score)')
    .eq('competition_id', competitionId).eq('status', 'submitted')

  const byCat = new Map<string, { id: string; total: number }[]>()
  for (const sub of (subs ?? []) as { id: string; category_id: string; scores: { score: number | null }[] }[]) {
    const nums = sub.scores.filter(s => s.score !== null).map(s => s.score as number)
    if (nums.length === 0) continue
    const total = aggregateScores(nums, comp.score_aggregation ?? 'sum', Math.max(1, comp.number_of_judges ?? 1))
    byCat.set(sub.category_id, [...(byCat.get(sub.category_id) ?? []), { id: sub.id, total }])
  }

  const finalistIds: string[] = []
  for (const rows of byCat.values()) {
    rows.sort((a, b) => b.total - a.total)
    const cutoff = rows[Math.min(comp.finalists_per_category, rows.length) - 1]?.total
    for (const r of rows) if (cutoff !== undefined && r.total >= cutoff) finalistIds.push(r.id)
  }
  if (finalistIds.length === 0) return { error: 'No scores yet, so there are no finalists to pick.' }

  const { data: judges } = await db.from('judge_tokens').select('id').eq('competition_id', competitionId)
  await db.from('submissions').update({ is_finalist: false }).eq('competition_id', competitionId)
  await db.from('submissions').update({ is_finalist: true }).in('id', finalistIds)

  // Keep round-1 scores, then clear the live score so judges re-score the finalists.
  const { data: finalistScores } = await db.from('scores').select('id, score').in('submission_id', finalistIds)
  for (const sc of (finalistScores ?? []) as { id: string; score: number | null }[]) {
    await db.from('scores').update({ round1_score: sc.score, score: null, rank: null }).eq('id', sc.id)
  }

  await db.from('judge_tokens').update({ submitted_at: null }).in('id', (judges ?? []).map((j: { id: string }) => j.id))
  await db.from('competitions').update({ current_round: 2, status: opts.status }).eq('id', competitionId)

  return { finalists: finalistIds.length }
}
