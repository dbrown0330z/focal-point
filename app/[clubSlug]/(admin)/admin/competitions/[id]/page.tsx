import { wallClockNow } from '@/lib/time/wall-clock'
import { getClubTimezone } from '@/lib/club-timezone'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubSlug, requireClubId } from '@/lib/club-context'
import { sendJudgeInvitation } from '@/lib/email/send'

function fmtDateSimple(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

export const dynamic = 'force-dynamic'
import { LifecycleActions }  from './LifecycleActions'
import { StatusBanner }      from './StatusBanner'
import { ScheduleSection }   from './ScheduleSection'
import { InlineTitle }       from './InlineTitle'
import { JudgeSection }      from './JudgeSection'
import { GroupSelect }       from './GroupSelect'
import { FinalsPanel }       from './FinalsPanel'
import { SetupSection }      from './SetupSection'
import { headers } from 'next/headers'
import { displayStatus } from '@/lib/competition-status'

function contextDate(
  tz: string,
  status: string,
  opensAt:          string | null,
  closesAt:         string | null,
  judgingOpensAt:   string | null,
  judgingClosesAt:  string | null,
  resultsAt:        string | null,
): string | null {
  const now = wallClockNow(tz)
  const fmt = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  if (status === 'draft' || status === 'open') {
    if (opensAt && new Date(opensAt) > now) return `Opens ${fmt(opensAt)}`
    const subsClosed   = closesAt       ? new Date(closesAt)       <= now : false
    const judgingOpen  = judgingOpensAt ? new Date(judgingOpensAt) <= now : false
    if (subsClosed && judgingOpen && judgingClosesAt) return `Judging closes ${fmt(judgingClosesAt)}`
    if (subsClosed && judgingOpensAt && !judgingOpen) return `Judging opens ${fmt(judgingOpensAt)}`
    if (closesAt && !subsClosed) return `Closes ${fmt(closesAt)}`
  }
  if (status === 'judging' || status === 'judging_on_hold') {
    if (judgingClosesAt) return `Judging closes ${fmt(judgingClosesAt)}`
  }
  if (status === 'results_pending' && resultsAt) return `Results ${fmt(resultsAt)}`
  return null
}

function toTitleCase(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

const statusStyles: Record<string, string> = {
  draft:             'bg-surface-1 text-content-secondary',
  scheduled:         'bg-surface-1 text-content-secondary',
  open:              'bg-status-success-bg text-status-success-text',
  judging:           'bg-status-warning-bg text-status-warning-text',
  judging_on_hold:   'bg-status-error-bg text-status-error-text',
  closed:            'bg-surface-1 text-content-secondary',
  cancelled:         'bg-surface-1 text-content-secondary',
  results_pending:   'bg-surface-1 text-content-secondary',
  results_published: 'bg-status-success-bg text-status-success-text',
}

export default async function CompetitionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const clubSlug        = await requireClubSlug()
  const clubId          = await requireClubId()
  const supabase        = await createClient()
  const admin = createServiceClient()
  const { data: clubDefaultsRow } = await admin.from('competition_defaults').select('*').eq('club_id', clubId).maybeSingle()
  const clubTz = await getClubTimezone(clubId)

  const { data: competition } = await admin
    .from('competitions')
    .select('*, competition_categories(*), judge_tokens(id, judge_name, judge_email, token, access_code, invitation_sent_at, submitted_at)')
    .eq('id', id)
    .single()

  if (!competition) notFound()

  // Fetch submission count and per-category breakdown in parallel with judge directory
  const [
    { count: submissionCount },
    { data: submissionRows },
    { data: judgeDirectory },
    { data: venueRows },
  ] = await Promise.all([
    admin
      .from('submissions')
      .select('id', { count: 'exact', head: true })
      .eq('competition_id', id),
    admin
      .from('submissions')
      .select('category_id, member_id')
      .eq('competition_id', id),
    admin
      .from('judge_directory')
      .select('id, name, email')
      .eq('club_id', clubId)
      .order('name', { ascending: true }),
    admin
      .from('competitions')
      .select('results_location_venue')
      .eq('club_id', clubId)
      .not('results_location_venue', 'is', null),
  ])

  // Club-year groups (migration 20261214000007) — empty list if it hasn't run yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: groupRows } = await (admin as any)
    .from('competition_groups').select('id, name, season_start_year')
    .eq('club_id', clubId).order('season_start_year', { ascending: false }) as { data: { id: string; name: string }[] | null }
  const currentGroupId = (competition as { group_id?: string | null }).group_id ?? null

  const headersList = await headers()
  const origin = `${headersList.get('x-forwarded-proto') ?? 'http'}://${headersList.get('host')}`

  const isTerminal = ['closed', 'cancelled', 'results_published'].includes(competition.status)
  const nameEditable = !isTerminal

  const comp = competition as typeof competition & {
    judging_opens_at?:                  string | null
    judging_closes_at?:                 string | null
    archived_at?:                       string | null
    cancelled_at?:                      string | null
    cancellation_reason?:               string | null
    results_at?:                        string | null
    results_event_type?:                string | null
    results_reveal_mode?:               string | null
    results_location_mode?:             string | null
    results_location_venue?:            string | null
    results_publish_timing?:            string | null
    results_publish_specific_at?:       string | null
    results_publish_visibility?:        string | null
    results_public_visibility_delay?:   number | null
  }

  const existingVenues = Array.from(new Set(
    (venueRows ?? [])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map(r => (r as any).results_location_venue as string | null)
      .filter((v): v is string => !!v)
  ))

  // Round 2 window (migration 20261215000001): separate query so the page works before it has run.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: round2Dates } = await (admin as any)
    .from('competitions').select('round2_opens_at, round2_closes_at').eq('id', id).maybeSingle() as
    { data: { round2_opens_at: string | null; round2_closes_at: string | null } | null }

  // Auto-transition: if judging window has opened, status is still 'open', and a judge is assigned
  const now = wallClockNow(clubTz)
  const judgeToken = comp.judge_tokens?.[0] ?? null
  if (
    competition.status === 'open' &&
    comp.judging_opens_at &&
    new Date(comp.judging_opens_at) <= now &&
    judgeToken
  ) {
    const { error: transErr } = await admin
      .from('competitions')
      .update({ status: 'judging' })
      .eq('id', id)
      .eq('status', 'open') // idempotent: no-op if already transitioned
    if (!transErr) {
      ;(competition as { status: string }).status = 'judging'
      // Send judge invitation if not already sent
      if (!judgeToken.invitation_sent_at && process.env.RESEND_API_KEY) {
        const { data: club } = await admin.from('club_settings').select('club_name').eq('club_id', clubId).single()
        try {
          await sendJudgeInvitation({
            judgeEmail:      judgeToken.judge_email,
            judgeFirstName:  judgeToken.judge_name.split(' ')[0],
            competitionName: competition.title,
            clubName:        club?.club_name ?? 'the club',
            judgingOpenDate: fmtDateSimple(comp.judging_opens_at),
            judgingCloseDate: fmtDateSimple(comp.judging_closes_at ?? null),
            judgingUrl:      `${origin}/judge/${judgeToken.token}`,
          })
          await admin.from('judge_tokens').update({ invitation_sent_at: new Date().toISOString() }).eq('id', judgeToken.id)
        } catch (e) {
          console.warn('Auto judge invitation failed:', e)
        }
      }
    }
  }

  const judgeName  = comp.judge_tokens?.[0]?.judge_name ?? null
  const categories = comp.competition_categories as { id: string; name: string }[]

  // Build per-category submission counts and distinct submitter count
  const catCountMap: Record<string, number> = {}
  const submitterSet = new Set<string>()
  for (const s of submissionRows ?? []) {
    catCountMap[s.category_id] = (catCountMap[s.category_id] ?? 0) + 1
    if (s.member_id) submitterSet.add(s.member_id)
  }
  const submitterCount = submitterSet.size
  const categoryData = categories.map(c => ({
    id:    c.id,
    name:  c.name,
    count: catCountMap[c.id] ?? 0,
  }))

  // Judge dropdown uses only the judge directory
  const members = (judgeDirectory ?? []).map(j => ({
    id:    `dir_${j.id}`,
    name:  j.name,
    email: j.email ?? '',
  }))

  return (
    <div className="space-y-8">

      {/* Breadcrumb */}
      <Link href={`/${clubSlug}/admin/competitions`} className="inline-flex items-center gap-1.5 text-sm text-content-secondary hover:text-content-primary transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Competitions
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-6">

        {/* Left: title + status chip + contextual date */}
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <InlineTitle id={id} title={competition.title} editable={nameEditable} />
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusStyles[displayStatus(competition.status, competition.opens_at ?? null, clubTz)] ?? 'bg-surface-1 text-content-secondary'}`}>
              {toTitleCase(displayStatus(competition.status, competition.opens_at ?? null, clubTz))}
            </span>
            {comp.archived_at && (
              <span className="rounded-full bg-surface-1 px-2.5 py-0.5 text-sm font-medium text-content-secondary">
                Archived
              </span>
            )}
            {(() => {
              const cd = contextDate(
                clubTz,
                competition.status,
                competition.opens_at ?? null,
                competition.closes_at ?? null,
                comp.judging_opens_at ?? null,
                comp.judging_closes_at ?? null,
                comp.results_at ?? null,
              )
              return cd ? <span className="text-sm text-content-secondary">{cd}</span> : null
            })()}
          </div>
        </div>

        {/* Right: lifecycle actions */}
        <div className="shrink-0">
          <LifecycleActions
            id={id}
            title={competition.title}
            status={competition.status}
            submissionCount={submissionCount ?? 0}
            isArchived={!!comp.archived_at}
          />
        </div>

      </div>

      {/* Results export — once judging has started */}
      {['judging', 'judging_on_hold', 'results_pending', 'results_published', 'closed'].includes(competition.status) && (
        <a
          href={`/${clubSlug}/admin/competitions/${id}/export`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-1 px-4 py-2 text-sm font-medium text-content-primary hover:bg-surface-2 transition-colors"
        >
          Download results (CSV)
        </a>
      )}

      {/* Results link — only when results are published */}
      {(competition.status === 'results_published' || competition.status === 'closed') && (
        <Link
          href={`/${clubSlug}/competitions/results/${id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-1 px-4 py-2 text-sm font-medium text-content-primary hover:bg-surface-2 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7Z" />
          </svg>
          View member results page →
        </Link>
      )}

      {(groupRows?.length ?? 0) > 0 && (
        <GroupSelect competitionId={id} groupId={currentGroupId} groups={groupRows ?? []} />
      )}

      {(competition as { judging_rounds?: number }).judging_rounds === 2 &&
        ['judging', 'results_pending'].includes(competition.status) && (
        <FinalsPanel
          competitionId={id}
          currentRound={((competition as { current_round?: number }).current_round ?? 1) as 1 | 2}
          finalistsPerCategory={(competition as { finalists_per_category?: number }).finalists_per_category ?? 3}
          canAdvance={true}
        />
      )}

      {/* Status banner */}
      <StatusBanner
        id={id}
        clubSlug={clubSlug}
        status={competition.status}
        opensAt={competition.opens_at ?? null}
        closesAt={competition.closes_at ?? null}
        judgingOpensAt={comp.judging_opens_at ?? null}
        judgingClosesAt={comp.judging_closes_at ?? null}
        cancelledAt={comp.cancelled_at ?? null}
        cancellationReason={comp.cancellation_reason ?? null}
        submissionCount={submissionCount ?? 0}
        submitterCount={submitterCount}
        judgeName={judgeName}
        categories={categoryData}
      />

      {/* Schedule */}
      <ScheduleSection
        id={id}
        status={competition.status}
        opensAt={competition.opens_at ?? null}
        closesAt={competition.closes_at ?? null}
        judgingOpensAt={comp.judging_opens_at ?? null}
        judgingClosesAt={comp.judging_closes_at ?? null}
        twoRounds={(competition as { judging_rounds?: number }).judging_rounds === 2}
        round2OpensAt={round2Dates?.round2_opens_at ?? null}
        round2ClosesAt={round2Dates?.round2_closes_at ?? null}
        results={{
          resultsAt:             comp.results_at                    ?? null,
          resultsEventType:      comp.results_event_type            ?? null,
          revealMode:            comp.results_reveal_mode           ?? null,
          locationMode:          comp.results_location_mode         ?? null,
          locationVenue:         comp.results_location_venue        ?? null,
          publishTiming:         comp.results_publish_timing        ?? null,
          publishSpecificAt:     comp.results_publish_specific_at   ?? null,
          publishVisibility:     comp.results_publish_visibility     ?? null,
          publicVisibilityDelay: comp.results_public_visibility_delay ?? null,
        }}
        existingVenues={existingVenues}
      />

      {/* Judge */}
      <section id="judge">
        <h2 className="mt-[15px] mb-3 text-sm font-medium uppercase tracking-wider text-content-secondary">Judge</h2>
        <JudgeSection
          competitionId={id}
          competitionStatus={competition.status}
          judgeTokens={comp.judge_tokens ?? []}
          judgingOpensAt={comp.judging_opens_at ?? null}
          judgingClosesAt={comp.judging_closes_at ?? null}
          origin={origin}
          members={members}
        />
      </section>

      {/* Setup: how this competition was configured */}
      {(() => {
        const c = competition as unknown as Record<string, unknown>
        const yn = (v: unknown) => (v ? 'Yes' : 'No')
        const reuse: Record<string, string> = {
          unrestricted: 'Unrestricted', once_per_type: 'Once per competition type',
          once_per_season: 'Once per season', once_ever: 'Once ever',
        }
        const dr = clubDefaultsRow as Record<string, unknown> | null
        const setupDefaults = dr ? {
          submission_limit:           dr.max_entries_per_member as number,
          max_entries_per_category:   (dr.max_entries_per_category as number | null) ?? null,
          image_reuse_rule:           dr.image_reuse_rule as string,
          require_capture_date:       !!dr.require_capture_date,
          capture_date_window_months: dr.require_capture_date
            ? Number(dr.capture_date_amount ?? 0) * (dr.capture_date_unit === 'years' ? 12 : 1) : null,
          max_long_edge:              dr.image_long_edge_preset === 'custom' ? (Number(dr.image_long_edge_custom) || null) : Number(dr.image_long_edge_preset),
          withdrawal_frees_slot:      !!dr.withdrawal_frees_slot,
          score_min:                  dr.score_min as number,
          score_max:                  dr.score_max as number,
          allow_half_points:          !!dr.allow_decimals,
          blind_judging:              !!dr.hide_member_names,
        } : undefined
        const entryCounts: Record<string, number> = {}
        for (const r of (submissionRows ?? [])) {
          if (r.category_id) entryCounts[r.category_id] = (entryCounts[r.category_id] ?? 0) + 1
        }
        const cats = (comp as unknown as { competition_categories?: { id: string; name: string }[] }).competition_categories ?? []
        const awardTypes = Array.isArray(c.award_types)
          ? (c.award_types as unknown[]).map(a => typeof a === 'string' ? a : String((a as { name?: string; label?: string })?.name ?? (a as { label?: string })?.label ?? '')).filter(Boolean)
          : []
        const perMember = c.submission_limit as number | null
        const perCat = c.max_entries_per_category as number | null
        const columns = [
          [
            { title: 'Basics', rows: [
              { label: 'Name', value: String(competition.title) },
              { label: 'Calendar name', value: String(c.short_title ?? '—') },
            ] },
            { title: 'Type', rows: [
              { label: 'Competition type', value: toTitleCase(String(c.preset ?? c.competition_type ?? '—')) },
              { label: 'Rounds', value: c.judging_rounds === 2 ? `Two (top ${c.finalists_per_category ?? 3} per category advance)` : 'One' },
              { label: 'Skill levels', value: yn(c.uses_levels) },
            ] },
            { title: 'Recognition', rows: [
              { label: 'Awards', value: c.awards_enabled ? (awardTypes.length ? awardTypes.join(', ') : 'Yes') : 'No' },
            ] },
          ],
          [
            { title: 'Entries', rows: [
              { label: 'Categories', value: cats.length ? cats.map(k => k.name).join(', ') : 'None yet' },
              { label: 'Entries per member', value: perMember != null ? String(perMember) : '—' },
              { label: 'Entries per category', value: perCat ? String(perCat) : 'No limit' },
              { label: 'Image reuse', value: reuse[String(c.image_reuse_rule)] ?? toTitleCase(String(c.image_reuse_rule ?? '—')) },
              { label: 'Capture date required', value: c.require_capture_date ? `Yes${c.capture_date_window_months ? `, within ${c.capture_date_window_months} months` : ''}` : 'No' },
              { label: 'Max image size', value: c.max_long_edge ? `${c.max_long_edge} px long edge` : 'No limit' },
              { label: 'Withdrawal frees the slot', value: yn(c.withdrawal_frees_slot) },
              { label: 'Notes to judge', value: yn(c.allow_notes_to_judge) },
            ] },
          ],
          [
            { title: 'Judging', rows: [
              { label: 'Judges', value: String(c.number_of_judges ?? 1) },
              { label: 'Scoring', value: c.score_min != null ? `${c.score_min} to ${c.score_max}${c.allow_half_points ? ', half points allowed' : ''}` : '—' },
              { label: 'Blind judging', value: yn(c.blind_judging) },
              { label: 'Instructions for the judge', value: c.judge_instructions ? String(c.judge_instructions) : '—' },
            ] },
          ],
        ]
        const summary = `${cats.length} categor${cats.length === 1 ? 'y' : 'ies'} · ${perMember ?? '—'} per member${perCat ? `, ${perCat} per category` : ''}`
        return (
          <section>
            <h2 className="mt-[15px] mb-3 text-sm font-medium uppercase tracking-wider text-content-secondary">Setup</h2>
            <SetupSection
              id={id}
              status={competition.status}
              entryCount={submissionCount ?? 0}
              values={{
                submission_limit:           (c.submission_limit as number | null) ?? null,
                max_entries_per_category:   (c.max_entries_per_category as number | null) ?? null,
                image_reuse_rule:           (c.image_reuse_rule as string | null) ?? null,
                require_capture_date:       !!c.require_capture_date,
                capture_date_window_months: (c.capture_date_window_months as number | null) ?? null,
                max_long_edge:              (c.max_long_edge as number | null) ?? null,
                withdrawal_frees_slot:      !!c.withdrawal_frees_slot,
                allow_notes_to_judge:       !!c.allow_notes_to_judge,
                judge_instructions:         (c.judge_instructions as string | null) ?? null,
                score_min:                  (c.score_min as number | null) ?? null,
                score_max:                  (c.score_max as number | null) ?? null,
                allow_half_points:          !!c.allow_half_points,
                number_of_judges:           (c.number_of_judges as number | null) ?? null,
                blind_judging:              !!c.blind_judging,
              }}
              defaults={setupDefaults}
              categories={cats}
              entryCounts={entryCounts}
              summary={summary}
              columns={columns}
            />
          </section>
        )
      })()}



    </div>
  )
}
