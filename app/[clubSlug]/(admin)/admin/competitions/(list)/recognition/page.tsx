import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import RecognitionClient from './RecognitionClient'

export const dynamic = 'force-dynamic'

export default async function RecognitionPage() {
  const admin = createServiceClient()
  const clubId = await requireClubId()

  const { data: s } = await admin
    .from('club_settings')
    .select('poy_categories_factor, poy_separate_per_category, poy_branch_a_counting, poy_branch_a_top_n, poy_branch_a_exclude_n, poy_b1_counting, poy_b1_top_n, poy_b1_exclude_n, poy_b2_counting, poy_b2_top_n, poy_b2_exclude_n, poy_tiebreaker, poy_eligibility, poy_eligibility_min_dur, benchmark_config')
    .eq('club_id', clubId)
    .single()

  const { data: cd } = await admin
    .from('competition_defaults')
    .select('score_min, score_max')
    .eq('club_id', clubId)
    .maybeSingle()
  const scoreMin = cd?.score_min ?? 1
  const scoreMax = cd?.score_max ?? 10

  // award_tiers column added in migration 20261214000006 — tolerate it not having run yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: tierRow } = await (admin as any)
    .from('club_settings').select('award_tiers').eq('club_id', clubId).maybeSingle() as { data: { award_tiers: { id: string; name: string; color: string }[] | null } | null }

  const bc = s?.benchmark_config as {
    bands?: { id: string; name: string; color: string; minScore: number | null }[]
    bench_levels?: Record<string, { imagesRequired: number; cumulative: boolean }>
  } | null
  const savedBands = bc?.bands?.map(b => ({ ...b, minScore: b.minScore ?? '' as const }))

  return (
    <RecognitionClient
      initialTiers={tierRow?.award_tiers ?? undefined}
      initialBands={savedBands}
      initialBenchLevels={bc?.bench_levels}
      scoreMin={scoreMin}
      scoreMax={scoreMax}
      initialPoy={s ? {
        poy_categories_factor:     s.poy_categories_factor     ?? false,
        poy_separate_per_category: s.poy_separate_per_category ?? false,
        poy_branch_a_counting:     (s.poy_branch_a_counting    ?? 'all') as 'all' | 'top_n' | 'exclude_lowest',
        poy_branch_a_top_n:        s.poy_branch_a_top_n        ?? 5,
        poy_branch_a_exclude_n:    s.poy_branch_a_exclude_n    ?? 1,
        poy_b1_counting:           (s.poy_b1_counting          ?? 'top_n') as 'all' | 'top_n' | 'exclude_lowest',
        poy_b1_top_n:              s.poy_b1_top_n              ?? 3,
        poy_b1_exclude_n:          s.poy_b1_exclude_n          ?? 1,
        poy_b2_counting:           (s.poy_b2_counting          ?? 'top_n') as 'top_n' | 'exclude_lowest',
        poy_b2_top_n:              s.poy_b2_top_n              ?? 4,
        poy_b2_exclude_n:          s.poy_b2_exclude_n          ?? 1,
        poy_tiebreaker:            (s.poy_tiebreaker           ?? 'next_highest') as 'next_highest' | 'most_images' | 'admin_decision',
        poy_eligibility:           (s.poy_eligibility          ?? 'active_members') as 'active_members' | 'all_members' | 'min_duration',
        poy_eligibility_min_dur:   (s.poy_eligibility_min_dur  ?? '6_months') as '1_month' | '3_months' | '6_months' | '1_year',
      } : undefined}
    />
  )
}
