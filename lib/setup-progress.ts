import 'server-only'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

export type SetupStep = 'basics' | 'site-pages' | 'homepage' | 'about' | 'join'

/**
 * Record that the admin saved something on a setup page. Any save counts —
 * the setup banner chip no longer requires every field to be filled in.
 * Best-effort: never fails the calling save.
 */
export async function markSetupStep(step: SetupStep): Promise<void> {
  try {
    const clubId = await requireClubId()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = createServiceClient() as any
    const { data } = await sb.from('club_settings').select('setup_touched').eq('club_id', clubId).maybeSingle()
    const current: string[] = data?.setup_touched ?? []
    if (!current.includes(step)) {
      await sb.from('club_settings').update({ setup_touched: [...current, step] }).eq('club_id', clubId)
    }
    revalidatePath('/', 'layout')
  } catch {
    /* ignore */
  }
}
