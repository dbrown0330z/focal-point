'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { parseSlideshowSettings, type SlideshowSettings } from '@/lib/slideshow'

/** Saves what the slideshow shows as the club's default. Admins only. */
export async function saveSlideshowDefaults(settings: SlideshowSettings): Promise<{ error?: string }> {
  const clubId = await requireClubId()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not signed in.' }
  const admin = createServiceClient()
  const { data: m } = await admin.from('club_memberships').select('role').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
  if (m?.role !== 'admin') return { error: 'Only club admins can change this.' }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (admin as any).from('club_settings')
    .update({ slideshow_settings: parseSlideshowSettings(settings) })
    .eq('club_id', clubId)
  if (error) return { error: error.message.includes('slideshow_settings') ? 'Saving defaults needs a database update that has not been applied yet.' : error.message }
  return {}
}
