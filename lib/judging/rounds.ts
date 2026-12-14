import type { SupabaseClient } from '@supabase/supabase-js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>

/**
 * True when judges should only see finalists: a two-round competition that has advanced to
 * round 2. Tolerant of migration 20261214000008 not having run (then it's always false).
 */
export async function isFinalsRound(db: Db, competitionId: string): Promise<boolean> {
  const { data, error } = await db.from('competitions').select('judging_rounds, current_round').eq('id', competitionId).maybeSingle()
  return !error && data?.judging_rounds === 2 && data?.current_round === 2
}
