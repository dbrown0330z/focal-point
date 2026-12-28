import type { SupabaseClient } from '@supabase/supabase-js'

// Enforces competitions.require_capture_date / capture_date_window_months on the server,
// so every submit path (library, upload, full submit page) applies the same rule.
// An image with no capture date in its metadata is allowed through (the submit page flags it for review).

export async function checkCaptureDate(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: SupabaseClient<any, any, any>,
  competitionId: string,
  exif: Record<string, unknown> | null | undefined,
): Promise<string | null> {
  const { data: comp } = await db
    .from('competitions')
    .select('require_capture_date, capture_date_window_months')
    .eq('id', competitionId)
    .single()
  if (!comp?.require_capture_date || !comp.capture_date_window_months) return null

  const raw = exif?.DateTimeOriginal
  if (!raw) return null
  const captured = raw instanceof Date ? raw : new Date(String(raw))
  if (isNaN(captured.getTime())) return null

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - (comp.capture_date_window_months as number))
  if (captured >= cutoff) return null

  const months = comp.capture_date_window_months as number
  const span = months % 12 === 0 ? `${months / 12} year${months === 12 ? '' : 's'}` : `${months} months`
  return `This photo was captured on ${captured.toLocaleDateString('en-US')}, which is outside this competition's limit. Photos must have been taken within the last ${span}.`
}

/** Loads a member's library image and checks its capture date. */
export async function checkLibraryImageCaptureDate(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: SupabaseClient<any, any, any>,
  imageId: string,
  competitionId: string,
): Promise<string | null> {
  const { data: img } = await db.from('images').select('exif_data').eq('id', imageId).maybeSingle()
  return checkCaptureDate(db, competitionId, (img?.exif_data ?? null) as Record<string, unknown> | null)
}
