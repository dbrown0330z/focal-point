import type { SupabaseClient } from '@supabase/supabase-js'

// Enforces competitions.image_reuse_rule when a member enters an existing library image.
// While another entry is still in a running competition the database trigger blocks the image;
// this check covers earlier, finished competitions according to the admin's chosen rule.

type Rule = 'unrestricted' | 'once_per_type' | 'once_per_season' | 'once_ever'

/** Season number for a date: seasons start in `startMonth` (1-12). */
function seasonOf(d: Date, startMonth: number): number {
  return d.getUTCMonth() + 1 >= startMonth ? d.getUTCFullYear() : d.getUTCFullYear() - 1
}

export async function checkImageReuse(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: SupabaseClient<any, any, any>,
  imageId: string,
  competitionId: string,
  clubId: string | null,
): Promise<string | null> {
  const { data: current } = await db
    .from('competitions')
    .select('image_reuse_rule, competition_type, closes_at, opens_at')
    .eq('id', competitionId)
    .single()
  if (!current) return null

  const rule = (current.image_reuse_rule ?? 'unrestricted') as Rule
  if (rule === 'unrestricted') return null

  const { data: prior } = await db
    .from('submissions')
    .select('competitions!submissions_competition_id_fkey(title, status, competition_type, closes_at, opens_at, deleted_at)')
    .eq('image_id', imageId)
    .eq('status', 'submitted')
    .neq('competition_id', competitionId)

  type Prior = { title: string; status: string; competition_type: string | null; closes_at: string | null; opens_at: string | null; deleted_at: string | null }
  const earlier = ((prior ?? []) as unknown as { competitions: Prior | null }[])
    .map(p => p.competitions)
    .filter((c): c is Prior => !!c && !c.deleted_at && c.status !== 'cancelled')
  if (earlier.length === 0) return null

  if (rule === 'once_ever') {
    return `This photo was already entered in "${earlier[0].title}". This competition allows each photo to be entered only once, ever.`
  }

  if (rule === 'once_per_type') {
    const type = current.competition_type ?? 'digital'
    const hit  = earlier.find(c => (c.competition_type ?? 'digital') === type)
    return hit
      ? `This photo was already entered in "${hit.title}". This competition allows a photo to be entered once per competition type (digital or print).`
      : null
  }

  // once_per_season
  let startMonth = 9
  if (clubId) {
    const { data: settings } = await db.from('club_settings').select('season_start_month').eq('club_id', clubId).maybeSingle()
    startMonth = (settings?.season_start_month as number | null) ?? 9
  }
  const when = (c: { closes_at: string | null; opens_at: string | null }) => new Date(c.closes_at ?? c.opens_at ?? Date.now())
  const thisSeason = seasonOf(when(current), startMonth)
  const hit = earlier.find(c => seasonOf(when(c), startMonth) === thisSeason)
  return hit
    ? `This photo was already entered in "${hit.title}" this season. This competition allows each photo to be entered once per season.`
    : null
}
