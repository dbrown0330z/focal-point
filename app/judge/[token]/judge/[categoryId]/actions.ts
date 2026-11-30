'use server'

import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/service'
import { sendAdminJudgeDQ } from '@/lib/email/send'

// ── Shared: validate token and return judge_token row ─────────────────────────
// Service client throughout — judges have no Supabase auth session.
async function getValidJudgeToken(token: string) {
  const service = createServiceClient()
  const { data: judgeToken } = await service
    .from('judge_tokens')
    .select('id, competitions(status, score_min, score_max)')
    .eq('token', token)
    .single()

  const competition = judgeToken?.competitions as unknown as {
    status:    string
    score_min: number
    score_max: number
  } | null

  if (!judgeToken || competition?.status !== 'judging') {
    redirect(`/judge/${token}/expired`)
  }

  return { judgeToken, competition: competition! }
}

// ── Save a numeric score (and notes) ─────────────────────────────────────────
export async function saveScore(
  token:        string,
  submissionId: string,
  score:        number,
  notes:        string | null,
): Promise<void> {
  const { judgeToken, competition } = await getValidJudgeToken(token)

  const min     = competition.score_min ?? 1
  const max     = competition.score_max ?? 10
  const clamped = Math.min(max, Math.max(min, score))

  const service = createServiceClient()
  await service.from('scores').upsert(
    {
      submission_id:  submissionId,
      judge_token_id: judgeToken.id,
      score:          clamped,
      notes:          notes ?? null,
    },
    { onConflict: 'submission_id,judge_token_id' },
  )
}

// ── Save within-group rank for tie-breaking ───────────────────────────────────
export async function saveRank(
  token:        string,
  submissionId: string,
  rank:         number | null,
): Promise<void> {
  const { judgeToken } = await getValidJudgeToken(token)

  const service = createServiceClient()
  await service
    .from('scores')
    .update({ rank })
    .eq('submission_id', submissionId)
    .eq('judge_token_id', judgeToken.id)
}

// ── Toggle flagged state ──────────────────────────────────────────────────────
export async function saveFlag(
  token:        string,
  submissionId: string,
  flagged:      boolean,
): Promise<void> {
  const { judgeToken } = await getValidJudgeToken(token)

  const service = createServiceClient()
  // Upsert so flagging works even on images that haven't been scored yet.
  // score is omitted intentionally — ON CONFLICT only updates the flagged column.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await service.from('scores').upsert(
    { submission_id: submissionId, judge_token_id: judgeToken.id, flagged } as any,
    { onConflict: 'submission_id,judge_token_id' },
  )
}

// ── Save an award assignment ──────────────────────────────────────────────────
export async function saveAward(
  token:        string,
  submissionId: string,
  awardId:      string | null,
): Promise<void> {
  const { judgeToken } = await getValidJudgeToken(token)

  const service = createServiceClient()
  await service
    .from('scores')
    .update({ award_id: awardId })
    .eq('submission_id', submissionId)
    .eq('judge_token_id', judgeToken.id)
}

// ── Mark the awards pass for a category as complete ───────────────────────────
export async function markAwardsComplete(
  token:      string,
  categoryId: string,
): Promise<void> {
  const { judgeToken } = await getValidJudgeToken(token)

  const service = createServiceClient()
  await service
    .from('judge_category_awards')
    .upsert(
      { judge_token_id: judgeToken.id, category_id: categoryId },
      { onConflict: 'judge_token_id,category_id' },
    )
}

// ── Reset all scores for this judge (all categories) + un-submit ─────────────
export async function resetAllJudgeScores(
  token: string,
): Promise<{ error?: string }> {
  const service = createServiceClient()

  const { data: judgeToken } = await service
    .from('judge_tokens')
    .select('id')
    .eq('token', token)
    .single()

  if (!judgeToken) return { error: 'Invalid token' }

  // Delete every score row this judge produced
  await service
    .from('scores')
    .delete()
    .eq('judge_token_id', judgeToken.id)

  // Clear submission state
  await service
    .from('judge_tokens')
    .update({ submitted_at: null })
    .eq('id', judgeToken.id)

  return {}
}

// ── Notify admins that judge has DQ'd an image ───────────────────────────────
export async function notifyAdminsDQ(
  token:        string,
  submissionId: string,
  imageTitle:   string,
  reason:       string,
): Promise<void> {
  try {
    const service = createServiceClient()

    const { data: judgeToken } = await service
      .from('judge_tokens')
      .select('id, judge_name, competition_id, competitions(title, club_id)')
      .eq('token', token)
      .single()

    if (!judgeToken) return
    const competition = judgeToken.competitions as unknown as { title: string; club_id: string } | null
    if (!competition) return

    const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://focalpointhq.com'

    const [{ data: clubSettings }, { data: clubRow }] = await Promise.all([
      service.from('club_settings').select('club_name').eq('club_id', competition.club_id).maybeSingle(),
      service.from('clubs').select('slug').eq('id', competition.club_id).maybeSingle(),
    ])

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const clubName = (clubSettings as any)?.club_name ?? 'Your club'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const clubSlug = (clubRow as any)?.slug ?? ''
    const reviewUrl = `${base}/${clubSlug}/admin/competitions/${judgeToken.competition_id}`

    const { data: adminMemberships } = await service
      .from('club_memberships')
      .select('user_id')
      .eq('club_id', competition.club_id)
      .eq('role', 'admin')

    if (!adminMemberships?.length) return

    const adminUserIds = adminMemberships.map(a => a.user_id)
    const [{ data: adminProfiles }, { data: { users: adminUsers } }] = await Promise.all([
      service.from('profiles').select('id, first_name, display_name').in('id', adminUserIds),
      service.auth.admin.listUsers({ perPage: 1000 }),
    ])

    const adminEmails: Record<string, string> = {}
    for (const u of adminUsers) {
      if (u.email && adminUserIds.includes(u.id)) adminEmails[u.id] = u.email
    }
    const profileById: Record<string, { first_name: string | null; display_name: string }> = {}
    for (const p of adminProfiles ?? []) profileById[p.id] = p

    await Promise.allSettled(
      adminUserIds.map(adminId => {
        const email = adminEmails[adminId]
        if (!email) return Promise.resolve()
        const p = profileById[adminId]
        const adminFirstName = p?.first_name || p?.display_name?.split(' ')[0] || 'Admin'
        return sendAdminJudgeDQ({
          adminEmail:      email,
          adminFirstName,
          judgeName:       judgeToken.judge_name ?? 'The judge',
          imageTitle,
          competitionName: competition.title,
          clubName,
          reason,
          reviewUrl,
        })
      })
    )
  } catch (err) {
    console.error('[notifyAdminsDQ] failed to notify admins:', err)
  }
}

// ── Save judge upload URL to scores row ───────────────────────────────────────
export async function saveJudgeUpload(
  token:        string,
  submissionId: string,
  uploadUrl:    string,
): Promise<void> {
  const { judgeToken } = await getValidJudgeToken(token)
  const service = createServiceClient()
  await service.from('scores').upsert(
    { submission_id: submissionId, judge_token_id: judgeToken.id, judge_upload_url: uploadUrl } as never,
    { onConflict: 'submission_id,judge_token_id' },
  )
}

// ── Apply bucket scores as starting points ────────────────────────────────────
export async function applyBucketScores(
  token:    string,
  buckets:  { submissionId: string; score: number }[],
): Promise<void> {
  const { judgeToken, competition } = await getValidJudgeToken(token)

  const min = competition.score_min ?? 1
  const max = competition.score_max ?? 10
  const service = createServiceClient()

  await Promise.all(
    buckets.map(({ submissionId, score }) => {
      const clamped = Math.min(max, Math.max(min, score))
      return service.from('scores').upsert(
        {
          submission_id:  submissionId,
          judge_token_id: judgeToken.id,
          score:          clamped,
          notes:          null,
        },
        { onConflict: 'submission_id,judge_token_id', ignoreDuplicates: true },
      )
    }),
  )
}
