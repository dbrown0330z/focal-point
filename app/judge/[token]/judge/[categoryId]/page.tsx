import { isFinalsRound } from '@/lib/judging/rounds'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'
import JudgingClient from './JudgingClient'

export type SubmissionForJudge = {
  id:              string
  entryNumber:     number
  imageTitle:      string
  description:     string | null
  thumbUrl:        string
  fullUrl:         string
  score:           number | null
  notes:           string | null
  rank:            number | null
  flagged:         boolean
  memberName:      string | null
  exifData:        Record<string, unknown> | null
  judgeUploadUrl:  string | null
  /** Skill level snapshot at entry; only set when the competition uses levels. */
  memberLevel?:    string | null
}

export default async function JudgeCategoryPage({
  params,
}: {
  params: Promise<{ token: string; categoryId: string }>
}) {
  const { token, categoryId } = await params

  // Session guard
  const cookieStore = await cookies()
  if (cookieStore.get(`jv_${token}`)?.value !== '1') {
    redirect(`/judge/${token}/access`)
  }

  const supabase = createServiceClient()

  const { data: judgeToken } = await supabase
    .from('judge_tokens')
    .select(`id, judge_name, competition_id, submitted_at,
             competitions(title, status, score_min, score_max, preset,
                          allow_half_points, anonymise_members, anonymise_exif,
                          require_feedback, uses_levels)`)
    .eq('token', token)
    .single()

  const competition = judgeToken?.competitions as unknown as {
    title:             string
    status:            string
    score_min:         number
    score_max:         number
    preset:            string | null
    allow_half_points: boolean
    anonymise_members: boolean
    anonymise_exif:    boolean
    require_feedback:  boolean
    uses_levels?:      boolean | null
  } | null

  // Columns added in migration 20261214000002 — tolerate it not having run yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: extra } = await (supabase as any)
    .from('competitions').select('acceptance_threshold').eq('id', judgeToken?.competition_id ?? '').maybeSingle() as { data: { acceptance_threshold: number | null } | null }

  // judge_comments added in migration 20261214000005 — fall back to require_feedback if it hasn't run.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: commentsRow } = await (supabase as any)
    .from('competitions').select('judge_comments').eq('id', judgeToken?.competition_id ?? '').maybeSingle() as { data: { judge_comments: 'none' | 'optional' | 'required' } | null }

  // Allow submitted judges to review their scores even after the competition
  // has moved past 'judging' status.
  if (!judgeToken || (competition?.status !== 'judging' && !judgeToken.submitted_at)) {
    redirect(`/judge/${token}/expired`)
  }
  // competition is non-null here: judgeToken exists and joins competitions
  const comp = competition!

  // Validate category belongs to this competition
  const { data: category } = await supabase
    .from('competition_categories')
    .select('id, name')
    .eq('id', categoryId)
    .eq('competition_id', judgeToken.competition_id)
    .single()

  if (!category) redirect(`/judge/${token}/landing`)

  // All categories (for navigation)
  const { data: allCategories } = await supabase
    .from('competition_categories')
    .select('id, name')
    .eq('competition_id', judgeToken.competition_id)
    .order('created_at')

  // Submissions for this category (finalists only once a two-round competition reaches round 2)
  const finalsOnly = await isFinalsRound(supabase, judgeToken.competition_id)
  let subsQuery = supabase
    .from('submissions')
    .select('id, member_id, member_level, images(title, description, storage_path, exif_data), profiles!member_id(display_name)')
    .eq('competition_id', judgeToken.competition_id)
    .eq('category_id', categoryId)
    .eq('status', 'submitted')
  if (finalsOnly) subsQuery = (subsQuery as unknown as { eq: (c: string, v: boolean) => typeof subsQuery }).eq('is_finalist', true) // column from migration 20261214000008
  const { data: submissions } = await subsQuery.order('submitted_at')

  // Existing scores from this judge for these submissions
  const { data: scores } = await supabase
    .from('scores')
    .select('submission_id, score, notes, rank, flagged, judge_upload_url')
    .eq('judge_token_id', judgeToken.id)
    .in('submission_id', submissions?.map(s => s.id) ?? [])

  const scoreMap = new Map((scores ?? []).map(s => [s.submission_id, {
    score:           s.score,
    notes:           s.notes,
    rank:            s.rank,
    flagged:         s.flagged,
    judgeUploadUrl:  s.judge_upload_url ?? null,
  }]))

  // Build public URLs and hydrate — entry number is 1-based position in submission order
  const items: SubmissionForJudge[] = (submissions ?? []).map((sub, idx) => {
    const image   = sub.images as unknown as { title: string; description: string | null; storage_path: string; exif_data: Record<string, unknown> | null }
    const profile = sub.profiles as unknown as { display_name: string } | null
    const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(image.storage_path)
    const existing = scoreMap.get(sub.id)
    return {
      id:          sub.id,
      entryNumber: idx + 1,
      imageTitle:  image.title,
      description: image.description ?? null,
      thumbUrl:    publicUrl,
      fullUrl:     publicUrl,
      score:          existing?.score ?? null,
      notes:          existing?.notes ?? null,
      rank:           existing?.rank ?? null,
      flagged:        existing?.flagged ?? false,
      memberName:     profile?.display_name ?? null,
      exifData:       image.exif_data ?? null,
      judgeUploadUrl: existing?.judgeUploadUrl ?? null,
      memberLevel:    competition?.uses_levels ? ((sub as unknown as { member_level?: string | null }).member_level ?? 'No level') : null,
    }
  })

  const categoryIds = (allCategories ?? []).map(c => c.id)
  const currentIdx  = categoryIds.indexOf(categoryId)
  const prevCatId   = currentIdx > 0 ? categoryIds[currentIdx - 1] : null
  const nextCatId   = currentIdx < categoryIds.length - 1 ? categoryIds[currentIdx + 1] : null

  return (
    <JudgingClient
      token={token}
      categoryId={categoryId}
      categoryName={category.name}
      competitionTitle={comp.title}
      submissions={items}
      prevCategoryId={prevCatId}
      nextCategoryId={nextCatId}
      allCategories={(allCategories ?? []).map(c => ({ id: c.id, name: c.name }))}
      scoreMin={comp.score_min ?? 1}
      scoreMax={comp.score_max ?? 10}
      allowHalfPoints={comp.allow_half_points ?? false}
      feedbackMode={commentsRow?.judge_comments ?? (comp.require_feedback ? 'required' : 'optional')}
      showMemberName={!(comp.anonymise_members ?? true)}
      showExif={!(comp.anonymise_exif ?? true)}
      isSubmitted={!!judgeToken.submitted_at}
      preset={comp.preset ?? undefined}
      acceptanceThreshold={extra?.acceptance_threshold ?? null}
    />
  )
}
