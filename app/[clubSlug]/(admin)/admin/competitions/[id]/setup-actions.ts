'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { lockState, RAISE_ONLY, type SetupField } from '@/lib/competitions/setup-locks'

export type SetupChanges = Partial<Record<SetupField, string | number | boolean | null>>

/** Saves edited setup fields, enforcing the lock rules. `override` allows 'entries' level fields to change after entries exist. */
export async function updateCompetitionSetup(
  id: string, changes: SetupChanges, override: boolean,
): Promise<{ error?: string }> {
  const clubId = await requireClubId()
  const supabase = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any
  const { data: comp } = await db.from('competitions').select('*').eq('id', id).single()
  if (!comp || (comp.club_id && comp.club_id !== clubId)) return { error: 'Competition not found.' }
  const { count } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('competition_id', id)
  const entryCount = count ?? 0

  const update: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(changes) as [SetupField, unknown][]) {
    if (value === undefined || comp[key] === value) continue
    const { state, reason } = lockState(key, comp.status, entryCount)
    const raising = RAISE_ONLY.includes(key) && typeof value === 'number' && value >= (comp[key] ?? 0) && comp[key] !== null
    if (state === 'locked') return { error: `${reason} (${key.replace(/_/g, ' ')})` }
    if (state === 'override' && !override && !raising) return { error: `${reason} Confirm to change it anyway.` }
    update[key] = value
  }
  if ('score_min' in update || 'score_max' in update) {
    const min = Number(update.score_min ?? comp.score_min), max = Number(update.score_max ?? comp.score_max)
    if (!(min < max)) return { error: 'The highest score must be above the lowest score.' }
  }
  if ('blind_judging' in update) update.anonymise_members = update.blind_judging
  for (const k of ['submission_limit', 'number_of_judges'] as const) {
    if (k in update && (!Number.isInteger(update[k]) || (update[k] as number) < 1)) return { error: 'Numbers must be at least 1.' }
  }
  if (Object.keys(update).length === 0) return {}
  const { error } = await db.from('competitions').update(update).eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/admin/competitions/' + id)
  revalidatePath('/competitions')
  return {}
}
