// Competition groups. Today the only kind is a "season" group, one per club year, which
// year-end standings and results roll up by. Groups are optional and tolerant: if the
// table/column isn't there yet, or a competition has no group, callers fall back to the
// season date window (club_settings.season_start_month), exactly as before.
import type { SupabaseClient } from '@supabase/supabase-js'

/** Start year of the club year containing `date`. Club years start in `startMonth` (1-12). */
export function seasonStartYear(startMonth: number, date: Date = new Date()): number {
  return date.getMonth() + 1 >= startMonth ? date.getFullYear() : date.getFullYear() - 1
}

export const seasonName = (startYear: number) => `${startYear}–${startYear + 1}`

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>

/** Find the season group for a club year, or null if it doesn't exist (or groups aren't set up yet). */
export async function findSeasonGroupId(db: Db, clubId: string, startYear: number): Promise<string | null> {
  const { data, error } = await db
    .from('competition_groups').select('id')
    .eq('club_id', clubId).eq('kind', 'season').eq('season_start_year', startYear)
    .maybeSingle()
  return error ? null : (data?.id as string | undefined) ?? null
}

/** Find or create the season group containing `date`. Returns null if groups aren't available. */
export async function ensureSeasonGroupId(db: Db, clubId: string, date: Date): Promise<string | null> {
  const { data: settings } = await db.from('club_settings').select('season_start_month').eq('club_id', clubId).maybeSingle()
  const startYear = seasonStartYear((settings?.season_start_month as number | null) ?? 9, date)
  const existing = await findSeasonGroupId(db, clubId, startYear)
  if (existing) return existing
  const { data, error } = await db
    .from('competition_groups')
    .insert({ club_id: clubId, kind: 'season', name: seasonName(startYear), season_start_year: startYear })
    .select('id').single()
  if (error) return await findSeasonGroupId(db, clubId, startYear) // lost a race, or table missing
  return data.id as string
}

/**
 * Restrict a competitions query to one club year: members of the year's group, plus
 * ungrouped competitions whose close date falls in the year's date window.
 * With no group (none created yet), it is just the date window.
 */
export function inSeason<Q extends {
  or: (f: string) => Q; gte: (c: string, v: string) => Q; lt: (c: string, v: string) => Q
}>(q: Q, groupId: string | null, start: string, end: string): Q {
  if (!groupId) return q.gte('closes_at', start).lt('closes_at', end)
  return q.or(`group_id.eq.${groupId},and(group_id.is.null,closes_at.gte.${start},closes_at.lt.${end})`)
}
