/**
 * Site/Pages on-off switches.
 *
 * Core pages are always on (Homepage, My images, My galleries, Competitions → Current).
 * Everything listed here is optional and stored in club_settings.page_visibility
 * as `<key>_enabled` (missing = on).
 */
import { parsePageToggles, type PageToggles, type ToggleablePage } from '@/lib/page-toggles-shared'
import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

export { TOGGLEABLE_PAGES, parsePageToggles } from '@/lib/page-toggles-shared'
export type { PageToggles, ToggleablePage } from '@/lib/page-toggles-shared'

export async function getPageToggles(clubId?: string): Promise<PageToggles> {
  const id = clubId ?? await requireClubId()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (createServiceClient() as any)
    .from('club_settings').select('page_visibility').eq('club_id', id).maybeSingle()
  return parsePageToggles(data?.page_visibility)
}

/** Call at the top of a page/layout: 404s when an admin has switched the page off. */
export async function requirePageEnabled(...keys: ToggleablePage[]): Promise<void> {
  const toggles = await getPageToggles()
  if (keys.some(k => !toggles[k])) notFound()
}
