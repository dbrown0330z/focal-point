import { createServiceClient } from '@/lib/supabase/service'
import { requireClubSlug, requireClubId } from '@/lib/club-context'
import CompetitionsListClient from './CompetitionsListClient'
import { defaultConfig, type CompetitionConfig } from '@/types/competition'

export const dynamic = 'force-dynamic'

export default async function AdminCompetitionsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: openNew } = await searchParams
  const clubSlug = await requireClubSlug()
  const clubId   = await requireClubId()
  const supabase = createServiceClient()

  const [
    { data: competitions },
    { data: templates },
    { data: locations },
    { data: judgeDirectory },
  ] = await Promise.all([
    supabase
      .from('competitions')
      .select('id, title, status, opens_at, closes_at, judging_at, template_id, archived_at')
      .eq('club_id', clubId)
      .is('deleted_at', null)
      .order('opens_at', { ascending: false, nullsFirst: false }),
    supabase
      .from('competition_templates')
      .select('id, name, config')
      .eq('club_id', clubId)
      .order('name', { ascending: true }),
    supabase
      .from('meeting_locations')
      .select('id, name, address')
      .eq('club_id', clubId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('judge_directory')
      .select('id, name, email')
      .eq('club_id', clubId)
      .order('name', { ascending: true }),
  ])

  const competitionIds = (competitions ?? []).map(c => c.id)

  const [{ data: judgeTokens }, { data: submissionRows }] = competitionIds.length > 0
    ? await Promise.all([
        supabase
          .from('judge_tokens')
          .select('competition_id, judge_name')
          .in('competition_id', competitionIds),
        supabase
          .from('submissions')
          .select('competition_id')
          .in('competition_id', competitionIds),
      ])
    : [{ data: [] }, { data: [] }]

  const templateRows = (templates ?? []).map(t => ({
    id:     t.id,
    name:   t.name,
    config: t.config as unknown as CompetitionConfig,
  }))

  const [{ data: categoryRows }, { data: competitionDefaults }, { data: clubSettings }] = await Promise.all([
    supabase
      .from('competition_default_categories')
      .select('name')
      .eq('club_id', clubId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('competition_defaults')
      .select('*')
      .eq('club_id', clubId)
      .maybeSingle(),
    supabase
      .from('club_settings')
      .select('season_start_month, benchmark_config')
      .eq('club_id', clubId)
      .single(),
  ])

  // award_tiers column added in migration 20261214000006 — tolerate it not having run yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: tierRow } = await (supabase as any)
    .from('club_settings').select('award_tiers').eq('club_id', clubId).maybeSingle() as { data: { award_tiers: { id: string; name: string }[] | null } | null }
  const savedTiers = tierRow?.award_tiers?.length
    ? tierRow.award_tiers.map(t => ({ id: t.id, label: t.name, fixedCount: 1 }))
    : undefined

  const clubCategories = categoryRows?.map(r => r.name) ?? ['Open', 'Nature', 'Monochrome']

  // Build a partial CompetitionConfig from saved defaults to pre-populate the wizard
  const d = competitionDefaults
  const clubDefaults: Partial<CompetitionConfig> = {
    ...(savedTiers ? { awardTiers: savedTiers } : {}),
    ...(d ? {
    maxEntriesPerMember:         d.max_entries_per_member,
    maxEntriesPerCategory:       d.max_entries_per_category ?? undefined,
    imageLongEdgePreset:         d.image_long_edge_preset as CompetitionConfig['imageLongEdgePreset'],
    imageLongEdgeCustom:         d.image_long_edge_custom ?? undefined,
    requireCaptureDate:          d.require_capture_date,
    captureDateAmount:           d.capture_date_amount,
    captureDateUnit:             d.capture_date_unit as 'years' | 'months',
    imageReusePolicy:            d.image_reuse_rule as CompetitionConfig['imageReusePolicy'],
    allowWithdrawals:            d.withdrawal_frees_slot,
    judgingPreset:               d.judging_method as CompetitionConfig['judgingPreset'],
    scoreMin:                    d.score_min,
    scoreMax:                    d.score_max,
    allowDecimals:               d.allow_decimals,
    scoreAggregation:            d.score_aggregation as CompetitionConfig['scoreAggregation'],
    blindHideName:               d.hide_member_names,
    blindHideMetadata:           d.hide_exif_data,
    judgeComments:               d.require_judge_comments ? 'required' : 'none',
    minCommentLength:            d.judge_comments_min_chars,
    minimumScoreToPublish:       d.score_min_to_publish_enabled,
    minimumScoreToPublishValue:  d.score_min_to_publish,
    resultsVisibility:           d.results_visibility === 'public-same-time' ? 'public' : 'members',
  } : {}),
  }

  // Band chips shown in the wizard: highest first, then the catch-all.
  const savedBands = (clubSettings?.benchmark_config as { bands?: { name: string; minScore: number | null }[] } | null)?.bands
  const benchmarkBands: string[] | undefined = savedBands?.length
    ? [
        ...[...savedBands]
          .sort((a, b) => (b.minScore ?? 0) - (a.minScore ?? 0))
          .map(b => (b.minScore == null ? b.name : `${b.name} — ${b.minScore} or above`)),
        'Accepted — below all thresholds',
      ]
    : undefined
  const benchmarkTopScore: number | undefined = savedBands?.length
    ? Math.max(0, ...savedBands.map(b => b.minScore ?? 0))
    : undefined

  const defaultAudience: 'members-only' | 'members-first' | 'public' =
    d?.results_visibility === 'public-same-time' ? 'public'
    : d?.results_visibility === 'members-first' ? 'members-first' : 'members-only'

  // Only formally added judges appear in the judge-assignment dropdown.
  // Club members are not listed here — use Judge Directory to manage who can be assigned.
  const members = (judgeDirectory ?? []).map(j => ({
    id:    `dir_${j.id}`,
    name:  j.name,
    email: j.email,
  }))

  const meetingLocations = (locations ?? []).map(l =>
    l.address ? `${l.name} — ${l.address}` : l.name
  )

  // Group judges by competition
  const judgesByComp: Record<string, string[]> = {}
  for (const jt of judgeTokens ?? []) {
    if (!judgesByComp[jt.competition_id]) judgesByComp[jt.competition_id] = []
    if (!judgesByComp[jt.competition_id].includes(jt.judge_name)) judgesByComp[jt.competition_id].push(jt.judge_name)
  }

  // Count submissions by competition
  const submissionsByComp: Record<string, number> = {}
  for (const s of submissionRows ?? []) {
    submissionsByComp[s.competition_id] = (submissionsByComp[s.competition_id] ?? 0) + 1
  }

  const enrichedCompetitions = (competitions ?? [])
    .map(c => ({
      id:               c.id,
      title:            c.title,
      status:           c.status as 'draft' | 'open' | 'judging' | 'judging_on_hold' | 'closed' | 'cancelled' | 'results_pending' | 'results_published',
      opens_at:         c.opens_at,
      closes_at:        c.closes_at,
      judging_at:       c.judging_at,
      judging_opens_at: null as string | null,
      template_id:      c.template_id,
      judges:           judgesByComp[c.id] ?? [],
      submissionCount:  submissionsByComp[c.id] ?? 0,
      archived_at:      c.archived_at ?? null,
    }))
    .sort((a, b) => {
      const aDate = a.judging_at ?? a.closes_at ?? ''
      const bDate = b.judging_at ?? b.closes_at ?? ''
      return bDate.localeCompare(aDate)
    })

  const { data: levelRow } = await (supabase as any)
    .from('club_settings').select('member_classes_enabled').eq('club_id', clubId).maybeSingle() as { data: { member_classes_enabled: boolean | null } | null }

  return (
    <CompetitionsListClient
      competitions={enrichedCompetitions}
      templates={templateRows}
      members={members}
      meetingLocations={meetingLocations}
      clubCategories={clubCategories}
      clubDefaults={clubDefaults}
      defaultAudience={defaultAudience}
      benchmarkBands={benchmarkBands}
      benchmarkTopScore={benchmarkTopScore}
      defaultsReviewed={!!competitionDefaults || (categoryRows?.length ?? 0) > 0}
      clubSlug={clubSlug}
      levelsEnabled={levelRow?.member_classes_enabled ?? false}
      openCreateOnLoad={openNew === '1'}
      seasonStartMonth={clubSettings?.season_start_month ?? 1}
    />
  )
}
