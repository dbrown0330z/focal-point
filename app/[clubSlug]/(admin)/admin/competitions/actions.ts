'use server'

import { dropAcceptedForSalon } from '@/lib/award-sets'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers, cookies } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubSlug, requireClubId } from '@/lib/club-context'
import { sendJudgeInvitation, sendMemberCancellationNotification, sendJudgeCancellationNotification } from '@/lib/email/send'
import { aggregateScores } from '@/lib/judging/aggregate'
import { advanceCompetitionToFinals } from '@/lib/judging/advance'
import { ensureSeasonGroupId } from '@/lib/competition-groups'
import type { Database } from '@/types/database'
import type { CompetitionConfig, CompetitionSchedule, CompetitionType } from '@/types/competition'

type CompetitionStatus = Database['public']['Enums']['competition_status']

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toTs(date: string, endOfDay = false): string {
  return `${date}T${endOfDay ? '23:59:59' : '00:00:00'}`
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

async function getOrigin(): Promise<string> {
  const h = await headers()
  const proto = h.get('x-forwarded-proto') ?? 'http'
  const host  = h.get('host') ?? 'localhost'
  return `${proto}://${host}`
}

// ─── Competitions ─────────────────────────────────────────────────────────────

export async function createCompetition(formData: FormData) {
  const supabase = createServiceClient()
  const clubId   = await requireClubId()

  const { data: competition, error } = await supabase
    .from('competitions')
    .insert({
      club_id:          clubId,
      title:            formData.get('title') as string,
      submission_limit: Number(formData.get('submission_limit')),
      opens_at:         (formData.get('opens_at') as string) || null,
      closes_at:        (formData.get('closes_at') as string) || null,
    })
    .select('id')
    .single()

  if (error || !competition) redirect('/admin/competitions?error=' + encodeURIComponent(error?.message ?? 'Unknown error'))

  const categories = formData.getAll('category').map(c => c.toString().trim()).filter(Boolean)
  if (categories.length) {
    await supabase.from('competition_categories').insert(
      categories.map(name => ({ competition_id: competition.id, name }))
    )
  }

  redirect(`/admin/competitions/${competition.id}`)
}

export async function updateCompetition(id: string, formData: FormData) {
  const supabase = createServiceClient()

  await supabase
    .from('competitions')
    .update({
      title:            formData.get('title') as string,
      submission_limit: Number(formData.get('submission_limit')),
      opens_at:         (formData.get('opens_at') as string) || null,
      closes_at:        (formData.get('closes_at') as string) || null,
    })
    .eq('id', id)

  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/competitions')
}

export async function transitionStatus(id: string, status: CompetitionStatus) {
  const supabase = createServiceClient()
  const slug = await requireClubSlug()
  await supabase.from('competitions').update({ status }).eq('id', id)
  revalidatePath(`/${slug}/admin/competitions/${id}`)
  revalidatePath(`/${slug}/admin/competitions`)
  revalidatePath(`/${slug}/competitions`)
}

// Lets an admin bypass the judge access-code screen and go straight to the judging portal.
// Sets the same verification cookie the code-entry flow would set.
export async function adminOpenJudgePortal(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(`jv_${token}`, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: `/judge/${token}`,
    maxAge: 60 * 60 * 24 * 30,
  })
  redirect(`/judge/${token}/landing`)
}

// Cookie-only variant — no redirect; lets the client open the portal in a new tab.
export async function adminGrantJudgeAccess(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(`jv_${token}`, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: `/judge/${token}`,
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function publishCompetition(id: string) {
  const supabase = createServiceClient()
  const slug = await requireClubSlug()
  await supabase.from('competitions').update({ status: 'open' }).eq('id', id)
  revalidatePath(`/${slug}/admin/competitions/${id}`)
  revalidatePath(`/${slug}/admin/competitions`)
  revalidatePath(`/${slug}/competitions`)
}

export async function updateCompetitionTitle(id: string, title: string) {
  const supabase = createServiceClient()
  if (!title.trim()) return
  await supabase.from('competitions').update({ title: title.trim() }).eq('id', id)
  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/admin/competitions')
  revalidatePath('/competitions')
}

export async function updateScheduleField(
  id: string,
  field: 'opens_at' | 'closes_at' | 'judging_opens_at' | 'judging_closes_at' | 'round2_opens_at' | 'round2_closes_at' | 'results_at' | 'results_event_type',
  value: string | null,
) {
  const supabase = createServiceClient()
  // results_at / results_event_type (migration 20260418010000) and round2_* (20261215000001): silently skip if not yet run
  if (field === 'results_at' || field === 'results_event_type' || field === 'round2_opens_at' || field === 'round2_closes_at') {
    await supabase.from('competitions').update({ [field]: value }).eq('id', id)
    // ignore error — schema may not have these columns yet
  } else {
    await supabase.from('competitions').update({ [field]: value }).eq('id', id)
  }
  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/competitions')
}

export async function updateResultsEvent(
  id: string,
  data: {
    revealMode:             string
    // Meeting path
    eventDate:              string | null
    eventTime:              string | null
    resultsEventType:       string | null
    locationMode:           string
    locationVenue:          string | null
    publishTiming:          string
    publishSpecificDate:    string | null
    publishSpecificTime:    string | null
    // Auto-publish path
    publishAutoDate:        string | null
    publishAutoTime:        string | null
    // Shared
    publicVisibility:       string
    publicVisibilityDelay:  number
  },
) : Promise<{ error?: string }> {
  const supabase = createServiceClient()
  const slug = await requireClubSlug()

  // Results can't be announced before judging has closed
  const { data: jc } = await supabase.from('competitions').select('judging_closes_at').eq('id', id).single()
  const closeDay = jc?.judging_closes_at ? jc.judging_closes_at.slice(0, 10) : null
  const dates = [data.eventDate, data.publishAutoDate, data.publishSpecificDate].filter((d): d is string => !!d)
  if (closeDay && dates.some(d => d <= closeDay)) {
    return { error: 'Choose a date after judging closes on ' + closeDay + '.' }
  }

  // results_at: event datetime (meeting) or publish datetime (auto-publish)
  let resultsAt: string | null = null
  if (data.revealMode === 'meeting' && data.eventDate) {
    const time = data.eventTime || '00:00'
    resultsAt = `${data.eventDate}T${time}:00`
  } else if (data.revealMode === 'auto-publish' && data.publishAutoDate) {
    const time = data.publishAutoTime || '00:00'
    resultsAt = `${data.publishAutoDate}T${time}:00`
  }

  let publishSpecificAt: string | null = null
  if (data.revealMode === 'meeting' && data.publishTiming === 'specific-time' && data.publishSpecificDate) {
    const time = data.publishSpecificTime || '00:00'
    publishSpecificAt = `${data.publishSpecificDate}T${time}:00`
  }

  // Core fields — exist since migration 20260418010000, always safe to update
  await supabase
    .from('competitions')
    .update({
      results_at:         resultsAt,
      results_event_type: data.revealMode === 'meeting' ? (data.resultsEventType || null) : null,
    })
    .eq('id', id)

  // Extended fields — added in migrations 20260526000000 + 20260526000001
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase.from('competitions') as any)
    .update({
      results_reveal_mode:             data.revealMode,
      results_location_mode:           data.revealMode === 'meeting' ? data.locationMode : null,
      results_location_venue:          data.revealMode === 'meeting' ? (data.locationVenue || null) : null,
      results_publish_timing:          data.revealMode === 'meeting' ? data.publishTiming : null,
      results_publish_specific_at:     publishSpecificAt,
      results_publish_visibility:      data.publicVisibility,
      results_public_visibility_delay: data.publicVisibilityDelay,
    })
    .eq('id', id)
  // error intentionally ignored — columns may not exist in older deployments

  revalidatePath(`/${slug}/admin/competitions/${id}`)
  revalidatePath(`/${slug}/competitions`)
  return {}
}

// The wizard collects the results event (date, location, publishing) but it was never saved.
async function saveWizardResults(id: string, schedule: CompetitionSchedule) {
  const meeting = schedule.resultsRevealMode === 'meeting'
  await updateResultsEvent(id, {
    revealMode:          schedule.resultsRevealMode,
    eventDate:           meeting ? (schedule.eventDate || null) : null,
    eventTime:           meeting ? (schedule.eventTime || null) : null,
    resultsEventType:    meeting ? (schedule.eventName?.trim() || null) : null,
    locationMode:        schedule.eventLocationMode,
    locationVenue:       schedule.eventLocationVenue?.trim() || null,
    publishTiming:       schedule.publishTiming,
    publishSpecificDate: schedule.publishSpecificDate || null,
    publishSpecificTime: schedule.publishSpecificTime || null,
    publishAutoDate:     meeting ? null : (schedule.publishAutoDate || null),
    publishAutoTime:     meeting ? null : (schedule.publishAutoTime || null),
    publicVisibility:    schedule.publicVisibility,
    publicVisibilityDelay: schedule.publicVisibilityDelayHours,
  })
}

const SETUP_EDITABLE = ['draft', 'scheduled', 'open']

async function guardEditable(competitionId: string) {
  const clubId = await requireClubId()
  const supabase = createServiceClient()
  const { data: comp } = await supabase
    .from('competitions').select('status, club_id').eq('id', competitionId).single()
  if (!comp || (comp.club_id && comp.club_id !== clubId)) return { error: 'Competition not found.' as const }
  if (!SETUP_EDITABLE.includes(comp.status)) return { error: 'This can only be changed before judging starts.' as const }
  return { supabase, clubId }
}

export async function addCategory(competitionId: string, name: string): Promise<{ error?: string }> {
  const clean = name.trim()
  if (!clean) return { error: 'Enter a category name.' }
  const g = await guardEditable(competitionId)
  if ('error' in g) return { error: g.error }
  const { data: existing } = await g.supabase
    .from('competition_categories').select('name').eq('competition_id', competitionId)
  if ((existing ?? []).some(c => c.name.toLowerCase() === clean.toLowerCase())) return { error: 'That category already exists.' }
  const { error } = await g.supabase
    .from('competition_categories').insert({ competition_id: competitionId, name: clean, club_id: g.clubId })
  if (error) return { error: error.message }
  revalidatePath('/admin/competitions/' + competitionId)
  revalidatePath('/competitions')
  return {}
}

export async function removeCategory(categoryId: string, competitionId: string): Promise<{ error?: string }> {
  const g = await guardEditable(competitionId)
  if ('error' in g) return { error: g.error }
  const { count } = await g.supabase
    .from('submissions').select('id', { count: 'exact', head: true }).eq('category_id', categoryId)
  if ((count ?? 0) > 0) return { error: 'Members have already entered this category, so it can’t be removed.' }
  await g.supabase.from('competition_categories').delete().eq('id', categoryId).eq('competition_id', competitionId)
  revalidatePath('/admin/competitions/' + competitionId)
  revalidatePath('/competitions')
  return {}
}

export async function updateEntryLimits(
  competitionId: string, perMember: number, perCategory: number | null,
): Promise<{ error?: string }> {
  if (!Number.isInteger(perMember) || perMember < 1) return { error: 'Entries per member must be at least 1.' }
  if (perCategory !== null && (!Number.isInteger(perCategory) || perCategory < 1)) return { error: 'Entries per category must be at least 1.' }
  const g = await guardEditable(competitionId)
  if ('error' in g) return { error: g.error }
  const { error } = await g.supabase.from('competitions')
    .update({ submission_limit: perMember, max_entries_per_category: perCategory }).eq('id', competitionId)
  if (error) return { error: error.message }
  revalidatePath('/admin/competitions/' + competitionId)
  revalidatePath('/competitions')
  return {}
}

// ─── Judge management ─────────────────────────────────────────────────────────

export async function addJudge(competitionId: string, formData: FormData) {
  const supabase    = createServiceClient()
  const judgeName   = formData.get('judge_name')  as string
  const judgeEmail  = formData.get('judge_email') as string

  const { data: jt, error } = await supabase
    .from('judge_tokens')
    .insert({ competition_id: competitionId, club_id: await requireClubId(), judge_name: judgeName, judge_email: judgeEmail })
    .select('token')
    .single()

  if (error || !jt) {
    revalidatePath(`/admin/competitions/${competitionId}`)
    return
  }

  // Fetch competition details to personalise the invitation email
  const { data: comp } = await supabase
    .from('competitions')
    .select('title, judging_opens_at, judging_closes_at')
    .eq('id', competitionId)
    .single()

  const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()

  if (comp && process.env.RESEND_API_KEY) {
    const origin = await getOrigin()
    try {
      await sendJudgeInvitation({
        judgeEmail,
        judgeFirstName:   judgeName.split(' ')[0],
        competitionName:  comp.title,
        clubName:         club?.club_name ?? 'the club',
        judgingOpenDate:  fmtDate(comp.judging_opens_at),
        judgingCloseDate: fmtDate(comp.judging_closes_at),
        judgingUrl:       `${origin}/judge/${jt.token}`,
      })
      // Mark invitation as sent
      await supabase
        .from('judge_tokens')
        .update({ invitation_sent_at: new Date().toISOString() })
        .eq('token', jt.token)
    } catch (err) {
      console.warn('Judge invitation email failed:', err)
    }
  }

  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${competitionId}`)
  revalidatePath('/competitions')
}

export async function addJudgeFromMember(competitionId: string, memberId: string) {
  const supabase = createServiceClient()

  let judgeEmail = ''
  let judgeName  = ''

  if (memberId.startsWith('dir_')) {
    // Judge directory entry
    const dirId = memberId.slice(4)
    const { data: dirEntry } = await supabase
      .from('judge_directory')
      .select('name, email')
      .eq('id', dirId)
      .eq('club_id', await requireClubId())
      .single()
    if (!dirEntry) throw new Error('Judge not found in directory')
    judgeName  = dirEntry.name
    judgeEmail = dirEntry.email ?? ''
    if (!judgeEmail) throw new Error('Judge has no email address on file')
  } else {
    // Club member from profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('first_name, last_name')
      .eq('id', memberId)
      .single()
    if (!profile) throw new Error('Member not found')
    const { data: authUser } = await supabase.auth.admin.getUserById(memberId)
    judgeEmail = authUser?.user?.email ?? ''
    judgeName  = [profile.first_name, profile.last_name].filter(Boolean).join(' ')
    if (!judgeEmail) throw new Error('Member has no email address on file')
  }

  const { data: jt, error } = await supabase
    .from('judge_tokens')
    .insert({ competition_id: competitionId, club_id: await requireClubId(), judge_name: judgeName, judge_email: judgeEmail })
    .select('token')
    .single()

  if (error || !jt) {
    revalidatePath(`/admin/competitions/${competitionId}`)
    return
  }

  const { data: comp } = await supabase
    .from('competitions')
    .select('title, judging_opens_at, judging_closes_at')
    .eq('id', competitionId)
    .single()

  const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()

  if (comp && process.env.RESEND_API_KEY) {
    const origin = await getOrigin()
    try {
      await sendJudgeInvitation({
        judgeEmail,
        judgeFirstName:   judgeName.split(' ')[0],
        competitionName:  comp.title,
        clubName:         club?.club_name ?? 'the club',
        judgingOpenDate:  fmtDate(comp.judging_opens_at),
        judgingCloseDate: fmtDate(comp.judging_closes_at),
        judgingUrl:       `${origin}/judge/${jt.token}`,
      })
      await supabase
        .from('judge_tokens')
        .update({ invitation_sent_at: new Date().toISOString() })
        .eq('token', jt.token)
    } catch (err) {
      console.warn('Judge invitation email failed:', err)
    }
  }

  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${competitionId}`)
  revalidatePath('/competitions')
}

export async function removeJudge(judgeTokenId: string, competitionId: string) {
  const supabase = createServiceClient()
  await supabase.from('judge_tokens').delete().eq('id', judgeTokenId)
  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${competitionId}`)
  revalidatePath('/competitions')
}

// ─── Wizard: create from schedule ─────────────────────────────────────────────

export async function createCompetitionFromSchedule(args: {
  config:          CompetitionConfig
  schedule:        CompetitionSchedule
  competitionType: CompetitionType
  status?:         CompetitionStatus
}) {
  const supabase = createServiceClient()
  const clubId   = await requireClubId()
  const { config, schedule, status = 'draft' } = args

  const { data: competition, error } = await supabase
    .from('competitions')
    .insert({
      club_id:           clubId,
      title:             schedule.instanceName,
      short_title:       schedule.calendarTitle?.trim() || null,
      submission_limit:  config.maxEntriesPerMember,
      max_entries_per_category:   config.maxEntriesPerCategory ?? null,
      require_capture_date:       config.requireCaptureDate,
      capture_date_window_months: config.requireCaptureDate
        ? (config.captureDateUnit === 'years' ? config.captureDateAmount * 12 : config.captureDateAmount)
        : null,
      withdrawal_frees_slot:      config.allowWithdrawals,
      max_long_edge:              config.imageLongEdgePreset === 'custom'
        ? (config.imageLongEdgeCustom ?? undefined) : Number(config.imageLongEdgePreset),
      opens_at:          schedule.submissionsOpenDate  ? toTs(schedule.submissionsOpenDate)       : null,
      closes_at:         schedule.submissionsCloseDate ? toTs(schedule.submissionsCloseDate, true) : null,
      status,
      // Judging configuration
      score_min:         config.scoreMin,
      score_max:         config.scoreMax,
      allow_half_points: config.allowDecimals,
      anonymise_members: config.blindHideName,
      anonymise_exif:    config.blindHideMetadata,
      require_feedback:  config.judgeComments === 'required',
      blind_judging:     config.blindHideName,
      score_aggregation: config.scoreAggregation === 'drop-high-low' ? 'drop_extremes' : config.scoreAggregation,
      preset:            config.judgingPreset,
      competition_type:  args.competitionType,
      // DB stores snake_case ('once_per_type'); the wizard uses kebab-case
      image_reuse_rule:  config.imageReusePolicy.replace(/-/g, '_'),
      awards_enabled:    config.awardsEnabled || config.judgingPreset === 'awards-only',
      award_types:       (config.awardsEnabled || config.judgingPreset === 'awards-only' ? dropAcceptedForSalon(config.awardTiers, config.judgingPreset) : []) as unknown as import('@/types/database').Json,
    })
    .select('id')
    .single()

  if (error || !competition) throw new Error(error?.message ?? 'Failed to create competition')

  // Judging panel + salon acceptance — columns added in migration 20261214000002.
  // Silently skipped if migration hasn't run yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from('competitions').update({
    number_of_judges:     config.numberOfJudges,
    judge_comments:       config.judgeComments,
    acceptance_threshold: config.judgingPreset === 'salon' ? config.acceptanceThreshold : null,
  }).eq('id', competition.id)

  // Two-round judging — columns added in migration 20261214000008. Separate so a missing migration
  // can't drop the settings above.
  if (config.judgingPreset === 'simple-scored' && config.judgingRounds === 2) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('competitions').update({
      judging_rounds:         2,
      finalists_per_category: config.finalistsPerCategory,
    }).eq('id', competition.id)
  }

  // Club vote rules — column added in migration 20261214000011. Separate so a missing migration can't drop the settings above.
  if (config.judgingPreset === 'member-vote') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('competitions').update({
      vote_settings: {
        voter_eligibility: config.voterEligibility,
        self_vote_blocked: config.selfVoteBlocked,
        hide_names:        config.blindHideName,
        tie_handling:      config.tieHandling,
        votes_per_category: 1,
      },
    }).eq('id', competition.id)
  }

  // Skill levels — column added in migration 20261214000010. Separate so a missing migration can't drop the settings above.
  if (config.useLevels) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('competitions').update({ uses_levels: true }).eq('id', competition.id)
  }

  // Judging dates — columns added in migration 20260417000000.
  // Silently skipped if migration hasn't run yet.
  if (schedule.judgingOpenDate || schedule.judgingCloseDate) {
    await supabase
      .from('competitions')
      .update({
        judging_opens_at:  schedule.judgingOpenDate  ? toTs(schedule.judgingOpenDate)           : null,
        judging_closes_at: schedule.judgingCloseDate ? toTs(schedule.judgingCloseDate, true)    : null,
      })
      .eq('id', competition.id)
    // ignore error — schema may not have these columns yet
  }

  await saveWizardResults(competition.id, schedule)

  // Round 2 window — columns added in migration 20261215000001; silently skipped until it has run.
  if (schedule.round2OpenDate || schedule.round2CloseDate) {
    await supabase
      .from('competitions')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update({
        round2_opens_at:  schedule.round2OpenDate  ? toTs(schedule.round2OpenDate)        : null,
        round2_closes_at: schedule.round2CloseDate ? toTs(schedule.round2CloseDate, true) : null,
      } as any)
      .eq('id', competition.id)
  }

  // Auto-assign to the club-year group (created on demand). Silently skipped if migration 20261214000007 hasn't run.
  try {
    const when = schedule.submissionsCloseDate ?? schedule.submissionsOpenDate
    const groupId = await ensureSeasonGroupId(supabase, clubId, when ? new Date(`${when}T12:00:00`) : new Date())
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (groupId) await (supabase as any).from('competitions').update({ group_id: groupId }).eq('id', competition.id)
  } catch { /* groups not available yet */ }

  if (config.categories.length) {
    await supabase.from('competition_categories').insert(
      config.categories.map(name => ({ competition_id: competition.id, name }))
    )
  }

  revalidatePath('/admin/competitions')
  revalidatePath('/admin/competitions/templates')
  revalidatePath('/competitions')
}

// ─── Wizard: update schedule (edit flow) ──────────────────────────────────────

export async function updateCompetitionFromSchedule(id: string, args: {
  schedule: CompetitionSchedule
}) {
  const supabase = createServiceClient()
  const { schedule } = args

  const { error } = await supabase
    .from('competitions')
    .update({
      title:       schedule.instanceName,
      short_title: schedule.calendarTitle?.trim() || null,
      opens_at:    schedule.submissionsOpenDate  ? toTs(schedule.submissionsOpenDate)       : null,
      closes_at:   schedule.submissionsCloseDate ? toTs(schedule.submissionsCloseDate, true) : null,
    })
    .eq('id', id)

  if (error) throw new Error(error.message)

  // Judging dates — columns added in migration 20260417000000.
  // Silently skipped if migration hasn't run yet.
  if (schedule.judgingOpenDate || schedule.judgingCloseDate) {
    await supabase
      .from('competitions')
      .update({
        judging_opens_at:  schedule.judgingOpenDate  ? toTs(schedule.judgingOpenDate)           : null,
        judging_closes_at: schedule.judgingCloseDate ? toTs(schedule.judgingCloseDate, true)    : null,
      })
      .eq('id', id)
    // ignore error — schema may not have these columns yet
  }

  await saveWizardResults(id, schedule)

  // ── Judge assignment from wizard selection ─────────────────────────────────
  const selectedJudgeIds = (schedule.judgeIds ?? []).filter(Boolean)
  if (selectedJudgeIds.length > 0) {
    // Remove any existing judge tokens first
    await supabase.from('judge_tokens').delete().eq('competition_id', id)

    const { data: comp } = await supabase
      .from('competitions')
      .select('title, judging_opens_at, judging_closes_at')
      .eq('id', id)
      .single()

    const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()
    const origin = await getOrigin()

    for (const memberId of selectedJudgeIds) {
      let judgeName  = ''
      let judgeEmail = ''

      if (memberId.startsWith('dir_')) {
        // Judge directory entry
        const dirId = memberId.slice(4)
        const { data: dirEntry } = await supabase
          .from('judge_directory')
          .select('name, email')
          .eq('id', dirId)
          .eq('club_id', _clubId)
          .single()
        if (!dirEntry) continue
        judgeName  = dirEntry.name
        judgeEmail = dirEntry.email
      } else {
        // Club member profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', memberId)
          .single()
        if (!profile) continue
        const { data: authUser } = await supabase.auth.admin.getUserById(memberId)
        judgeEmail = authUser?.user?.email ?? ''
        judgeName  = [profile.first_name, profile.last_name].filter(Boolean).join(' ')
      }

      if (!judgeEmail) continue

      const { data: jt } = await supabase
        .from('judge_tokens')
        .insert({ competition_id: id, club_id: await requireClubId(), judge_name: judgeName, judge_email: judgeEmail })
        .select('token')
        .single()

      if (jt && comp && process.env.RESEND_API_KEY) {
        try {
          await sendJudgeInvitation({
            judgeEmail,
            judgeFirstName:   judgeName.split(' ')[0],
            competitionName:  comp.title,
            clubName:         club?.club_name ?? 'the club',
            judgingOpenDate:  fmtDate(comp.judging_opens_at),
            judgingCloseDate: fmtDate(comp.judging_closes_at),
            judgingUrl:       `${origin}/judge/${jt.token}`,
          })
          await supabase
            .from('judge_tokens')
            .update({ invitation_sent_at: new Date().toISOString() })
            .eq('token', jt.token)
        } catch (err) {
          console.warn('Judge invitation email failed:', err)
        }
      }
    }
  }

  // ── One-off judge (entered manually in wizard) ────────────────────────────
  const oneOff = schedule.judgeOneOff
  if (oneOff?.email && selectedJudgeIds.length === 0) {
    const judgeName  = [oneOff.firstName, oneOff.lastName].filter(Boolean).join(' ')
    const judgeEmail = oneOff.email.trim()

    if (oneOff.saveToDirectory) {
      await supabase
        .from('judge_directory')
        .upsert({ name: judgeName, email: judgeEmail, club_id: await requireClubId() }, { onConflict: 'club_id,email' })
    }

    const { data: comp } = await supabase
      .from('competitions')
      .select('title, judging_opens_at, judging_closes_at')
      .eq('id', id)
      .single()

    const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()
    const origin = await getOrigin()

    const { data: jt } = await supabase
      .from('judge_tokens')
      .insert({ competition_id: id, club_id: await requireClubId(), judge_name: judgeName, judge_email: judgeEmail })
      .select('token')
      .single()

    if (jt && comp && process.env.RESEND_API_KEY) {
      try {
        await sendJudgeInvitation({
          judgeEmail,
          judgeFirstName:   oneOff.firstName,
          competitionName:  comp.title,
          clubName:         club?.club_name ?? 'the club',
          judgingOpenDate:  fmtDate(comp.judging_opens_at),
          judgingCloseDate: fmtDate(comp.judging_closes_at),
          judgingUrl:       `${origin}/judge/${jt.token}`,
        })
        await supabase
          .from('judge_tokens')
          .update({ invitation_sent_at: new Date().toISOString() })
          .eq('token', jt.token)
      } catch (err) {
        console.warn('Judge invitation email failed:', err)
      }
    }
  }

  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/competitions')
}

// ─── Lifecycle: delete ────────────────────────────────────────────────────────

export async function deleteCompetition(id: string) {
  const supabase = createServiceClient()

  // Guard: no submissions allowed
  const { count } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('competition_id', id)

  if (count && count > 0) throw new Error('Cannot delete a competition that has submissions')

  // Notify judge if one is assigned
  const { data: judges } = await supabase
    .from('judge_tokens')
    .select('judge_name, judge_email')
    .eq('competition_id', id)

  const { data: comp } = await supabase
    .from('competitions')
    .select('title')
    .eq('id', id)
    .single()

  const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()

  if (judges?.length && comp && process.env.RESEND_API_KEY) {
    for (const judge of judges) {
      try {
        await sendJudgeCancellationNotification({
          judgeEmail:     judge.judge_email,
          judgeFirstName: judge.judge_name.split(' ')[0],
          competitionName: comp.title,
          clubName:        club?.club_name ?? 'the club',
        })
      } catch (err) {
        console.warn('Judge cancellation email failed:', err)
      }
    }
  }

  // Soft delete
  await supabase
    .from('competitions')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  const clubSlug = await requireClubSlug()
  revalidatePath(`/${clubSlug}/admin/competitions`)
  revalidatePath('/competitions')
  redirect(`/${clubSlug}/admin/competitions`)
}

// ─── Lifecycle: cancel ────────────────────────────────────────────────────────

export async function cancelCompetition(id: string, reason: string) {
  const supabase = createServiceClient()

  const { data: comp } = await supabase
    .from('competitions')
    .select('title')
    .eq('id', id)
    .single()

  const _clubId = await requireClubId()
  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', _clubId).single()

  // Notify members who submitted
  if (comp && process.env.RESEND_API_KEY) {
    const { data: submissions } = await supabase
      .from('submissions')
      .select('member_id')
      .eq('competition_id', id)

    const memberIds = [...new Set((submissions ?? []).map(s => s.member_id))]

    for (const memberId of memberIds) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name')
          .eq('id', memberId)
          .single()

        const { data: authUser } = await supabase.auth.admin.getUserById(memberId)
        const email = authUser?.user?.email
        if (!email) continue

        await sendMemberCancellationNotification({
          memberEmail:        email,
          memberFirstName:    profile?.first_name ?? 'Member',
          competitionName:    comp.title,
          cancellationReason: reason,
          clubName:           club?.club_name ?? 'the club',
        })
      } catch (err) {
        console.warn('Member cancellation email failed:', err)
      }
    }

    // Notify judge
    const { data: judges } = await supabase
      .from('judge_tokens')
      .select('judge_name, judge_email')
      .eq('competition_id', id)

    for (const judge of judges ?? []) {
      try {
        await sendJudgeCancellationNotification({
          judgeEmail:      judge.judge_email,
          judgeFirstName:  judge.judge_name.split(' ')[0],
          competitionName: comp.title,
          clubName:        club?.club_name ?? 'the club',
        })
      } catch (err) {
        console.warn('Judge cancellation email failed:', err)
      }
    }
  }

  await supabase
    .from('competitions')
    .update({
      status:              'cancelled',
      cancelled_at:        new Date().toISOString(),
      cancellation_reason: reason,
    })
    .eq('id', id)

  const clubSlug = await requireClubSlug()
  revalidatePath(`/${clubSlug}/admin/competitions`)
  revalidatePath(`/${clubSlug}/admin/competitions/${id}`)
  revalidatePath('/competitions')
  redirect(`/${clubSlug}/admin/competitions`)
}

// ─── Lifecycle: archive / unarchive ──────────────────────────────────────────

export async function archiveCompetition(id: string) {
  const supabase = createServiceClient()

  // If the competition never concluded, release all submitted images back to members
  const { data: comp } = await supabase
    .from('competitions')
    .select('status')
    .eq('id', id)
    .single()

  const concluded = comp?.status === 'results_published' || comp?.status === 'closed'

  if (!concluded) {
    await supabase
      .from('submissions')
      .update({ status: 'withdrawn' })
      .eq('competition_id', id)
      .eq('status', 'submitted')
  }

  await supabase
    .from('competitions')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)

  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/competitions')
}

export async function unarchiveCompetition(id: string) {
  const supabase = createServiceClient()
  await supabase
    .from('competitions')
    .update({ archived_at: null })
    .eq('id', id)
  revalidatePath('/admin/competitions')
  revalidatePath(`/admin/competitions/${id}`)
  revalidatePath('/competitions')
}

// ─── Legacy template-based create ─────────────────────────────────────────────

export async function createCompetitionFromTemplate(args: {
  templateId:      string
  title:           string
  description:     string | null
  opensAt:         string | null
  closesAt:        string | null
  status:          CompetitionStatus
  judgeNames:      string[]
  submissionLimit: number
}) {
  const supabase = createServiceClient()

  const { data: competition, error } = await supabase
    .from('competitions')
    .insert({
      club_id:          await requireClubId(),
      title:            args.title,
      description:      args.description,
      template_id:      args.templateId,
      submission_limit: args.submissionLimit,
      opens_at:         args.opensAt,
      closes_at:        args.closesAt,
      status:           args.status,
    })
    .select('id')
    .single()

  if (error || !competition) throw new Error(error?.message ?? 'Failed to create competition')

  const { data: tpl } = await supabase
    .from('competition_templates')
    .select('config')
    .eq('id', args.templateId)
    .eq('club_id', await requireClubId())
    .single()

  const config     = tpl?.config as Record<string, unknown> | null
  const categories = (config?.categories as string[] | undefined) ?? []
  if (categories.length) {
    await supabase.from('competition_categories').insert(
      categories.map(name => ({ competition_id: competition.id, name }))
    )
  }

  revalidatePath('/admin/competitions')
  revalidatePath('/competitions')
}


// ─── Competition groups ───────────────────────────────────────────────────────

/** Move a competition to a different group, or pass null to leave it ungrouped. */
export async function setCompetitionGroup(competitionId: string, groupId: string | null): Promise<{ error?: string }> {
  const supabase = createServiceClient()
  const clubId   = await requireClubId()
  if (groupId) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: g } = await (supabase as any).from('competition_groups').select('id').eq('id', groupId).eq('club_id', clubId).maybeSingle()
    if (!g) return { error: 'Group not found' }
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from('competitions').update({ group_id: groupId }).eq('id', competitionId).eq('club_id', clubId)
  if (error) return { error: error.message }
  revalidatePath(`/admin/competitions/${competitionId}`)
  revalidatePath('/competitions/results')
  revalidatePath('/our-club/members/standings')
  return {}
}


// ─── Two-round judging ────────────────────────────────────────────────────────

/**
 * Move a two-round competition from round 1 to the finals: the top `finalists_per_category`
 * images per category (ties included) become finalists, their round-1 scores are kept in
 * scores.round1_score and cleared for re-scoring, and every judge is re-opened.
 */
export async function advanceToFinals(competitionId: string): Promise<{ error?: string; finalists?: number }> {
  const supabase = createServiceClient()
  const clubId   = await requireClubId()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any

  const res = await advanceCompetitionToFinals(db, competitionId, clubId, { status: 'judging' })
  if (res.error) return res
  revalidatePath(`/admin/competitions/${competitionId}`)
  revalidatePath('/admin/competitions')
  return { finalists: res.finalists }
}
