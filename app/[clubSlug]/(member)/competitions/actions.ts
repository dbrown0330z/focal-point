'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getClubContext } from '@/lib/club-context'
import { checkImageReuse } from '@/lib/submissions/image-reuse'
import { checkCaptureDate, checkLibraryImageCaptureDate } from '@/lib/submissions/capture-date'
import { checkMemberLevel } from '@/lib/submissions/level-required'
import type { Json } from '@/types/database'

async function guardOpenCompetition(supabase: Awaited<ReturnType<typeof createClient>>, competitionId: string, userId: string, categoryId?: string) {
  const { data: comp } = await supabase
    .from('competitions')
    .select('status, submission_limit, max_entries_per_category')
    .eq('id', competitionId)
    .single()
  if (comp?.status !== 'open') throw new Error('Competition is not open for submissions')

  const { data: mine } = await supabase
    .from('submissions')
    .select('category_id')
    .eq('competition_id', competitionId)
    .eq('member_id', userId)
    .eq('status', 'submitted')
  const rows = mine ?? []

  if (rows.length >= (comp.submission_limit ?? 0)) {
    throw new Error(`You've entered the maximum of ${comp.submission_limit} images in this competition.`)
  }

  const perCat = comp.max_entries_per_category as number | null
  if (perCat && categoryId && rows.filter(r => r.category_id === categoryId).length >= perCat) {
    throw new Error("You've entered the max entries in this category.")
  }
}

/** The signed-in member's entry counts for a competition, so the submit form can block full categories up front. */
export async function getMemberLimitState(competitionId: string): Promise<{
  limit: number
  used: number
  perCategoryMax: number | null
  fullCategoryIds: string[]
} | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: comp } = await supabase
    .from('competitions')
    .select('submission_limit, max_entries_per_category')
    .eq('id', competitionId)
    .single()
  if (!comp) return null

  const { data: mine } = await supabase
    .from('submissions')
    .select('category_id')
    .eq('competition_id', competitionId)
    .eq('member_id', user.id)
    .eq('status', 'submitted')

  const perCat = (comp.max_entries_per_category as number | null) ?? null
  const counts: Record<string, number> = {}
  for (const r of mine ?? []) counts[r.category_id] = (counts[r.category_id] ?? 0) + 1

  return {
    limit: comp.submission_limit ?? 0,
    used: (mine ?? []).length,
    perCategoryMax: perCat,
    fullCategoryIds: perCat ? Object.keys(counts).filter(id => counts[id] >= perCat) : [],
  }
}

/** For each of the member's library images, why it can't be entered in this competition (reuse rule or capture date). */
export async function getIneligibleImages(competitionId: string): Promise<Record<string, string>> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return {}
  const admin = createServiceClient()
  const ctx = await getClubContext()

  const { data: imgs } = await admin.from('images').select('id').eq('owner_id', user.id)
  const out: Record<string, string> = {}
  await Promise.all((imgs ?? []).map(async img => {
    const reason =
      (await checkImageReuse(admin, img.id, competitionId, ctx?.clubId ?? null)) ??
      (await checkLibraryImageCaptureDate(admin, img.id, competitionId))
    if (reason) out[img.id] = reason
  }))
  return out
}

export async function submitFromLibrary(
  imageId: string,
  competitionId: string,
  categoryId: string
): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const admin = createServiceClient()
  const ctx = await getClubContext()
  const slug = ctx?.clubSlug ?? ''
  if (!user) redirect(`/${slug}/login`)

  try {
    await guardOpenCompetition(supabase, competitionId, user.id, categoryId)
  } catch (e) {
    return { error: (e as Error).message }
  }

  const levelError = await checkMemberLevel(admin, competitionId, user.id)
  if (levelError) return { error: levelError }

  const reuseError = await checkImageReuse(admin, imageId, competitionId, ctx?.clubId ?? null)
  if (reuseError) return { error: reuseError }

  const captureError = await checkLibraryImageCaptureDate(admin, imageId, competitionId)
  if (captureError) return { error: captureError }

  const { error } = await admin.from('submissions').insert({
    competition_id: competitionId,
    category_id: categoryId,
    image_id: imageId,
    member_id: user.id,
  })

  if (error) {
    const msg = error.code === '23505'
      ? 'That photo is already submitted to a competition'
      : error.message
    return { error: msg }
  }

  revalidatePath('/competitions')
  return { error: null }
}

export async function submitUploadedImage(data: {
  storagePath:   string
  title:         string
  description?:  string
  exifData:      Record<string, unknown> | null
  competitionId: string
  categoryId:    string
}): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const admin = createServiceClient()
  const ctx = await getClubContext()
  if (!user) redirect(`/${ctx?.clubSlug ?? ''}/login`)

  try {
    await guardOpenCompetition(supabase, data.competitionId, user.id, data.categoryId)
  } catch (e) {
    return { error: (e as Error).message }
  }

  const levelError2 = await checkMemberLevel(admin, data.competitionId, user.id)
  if (levelError2) return { error: levelError2 }

  const captureError2 = await checkCaptureDate(admin, data.competitionId, data.exifData)
  if (captureError2) return { error: captureError2 }

  const { data: img, error: imgErr } = await admin.from('images').insert({
    owner_id:     user.id,
    club_id:      ctx?.clubId ?? null,
    title:        data.title,
    description:  data.description || null,
    storage_path: data.storagePath,
    exif_data:    data.exifData as Json,
  }).select('id').single()

  if (imgErr || !img) return { error: imgErr?.message ?? 'Failed to save image' }

  const { error: subErr } = await admin.from('submissions').insert({
    competition_id: data.competitionId,
    category_id:    data.categoryId,
    image_id:       img.id,
    member_id:      user.id,
  })

  if (subErr) {
    await admin.from('images').delete().eq('id', img.id)
    const msg = subErr.code === '23505'
      ? 'That photo is already submitted to a competition'
      : subErr.message
    return { error: msg }
  }

  revalidatePath('/library')
  revalidatePath('/competitions')
  return { error: null }
}

export async function withdrawFromCompetition(
  submissionId: string
): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const _ctx = await getClubContext()
  if (!user) redirect(`/${_ctx?.clubSlug ?? ''}/login`)

  const { error } = await supabase
    .from('submissions')
    .update({ status: 'withdrawn' })
    .eq('id', submissionId)
    .eq('member_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/competitions')
  return { error: null }
}

export async function editImageTitleAction(
  imageId: string,
  newTitle: string
): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const _ctx2 = await getClubContext()
  if (!user) redirect(`/${_ctx2?.clubSlug ?? ''}/login`)

  const { error } = await supabase
    .from('images')
    .update({ title: newTitle.trim() })
    .eq('id', imageId)
    .eq('owner_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/competitions')
  return { error: null }
}

export async function changeCategoryAction(
  submissionId: string,
  newCategoryId: string
): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const _ctx3 = await getClubContext()
  if (!user) redirect(`/${_ctx3?.clubSlug ?? ''}/login`)

  const { data: sub } = await supabase
    .from('submissions')
    .select('competition_id, category_id')
    .eq('id', submissionId)
    .eq('member_id', user.id)
    .single()

  if (!sub) return { error: 'Submission not found' }

  const { data: comp } = await supabase
    .from('competitions')
    .select('status, max_entries_per_category')
    .eq('id', sub.competition_id)
    .single()

  if (comp?.status !== 'open') return { error: 'Category can only be changed while submissions are open' }

  const perCat = (comp?.max_entries_per_category as number | null) ?? null
  if (perCat && newCategoryId !== sub.category_id) {
    const { count } = await supabase
      .from('submissions')
      .select('id', { count: 'exact', head: true })
      .eq('competition_id', sub.competition_id)
      .eq('category_id', newCategoryId)
      .eq('member_id', user.id)
      .eq('status', 'submitted')
    if ((count ?? 0) >= perCat) return { error: "You've entered the max entries in that category." }
  }

  const { error } = await supabase
    .from('submissions')
    .update({ category_id: newCategoryId })
    .eq('id', submissionId)
    .eq('member_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/competitions')
  return { error: null }
}
