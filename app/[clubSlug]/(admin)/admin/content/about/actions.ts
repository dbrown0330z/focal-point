'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { markSetupStep } from '@/lib/setup-progress'

export type AboutPanelFields = {
  club_location?:           string | null
  contact_email?:           string | null
  annual_dues?:             string | null
  join_fee?:                string | null
  meeting_schedule?:        string | null
  meeting_notes?:           string | null
  founded_year?:            number | null
  website_url?:             string | null
  facebook_url?:            string | null
  instagram_url?:           string | null
  join_open?:               boolean
  panel_show_founded_year?: boolean
  panel_show_member_count?: boolean
  panel_show_schedule?:     boolean
  panel_show_location?:     boolean
  panel_show_instagram?:    boolean
  panel_show_facebook?:     boolean
  panel_show_join_button?:  boolean
  panel_show_contact?:      boolean
  panel_shown_social_ids?:  string[]
}

export async function saveAboutPanelFields(data: AboutPanelFields): Promise<{ error?: string }> {
  const supabase = createServiceClient()
  const clubId   = await requireClubId()
  const { error } = await supabase
    .from('club_settings')
    .update({ ...(data as any), updated_at: new Date().toISOString() })
    .eq('club_id', clubId)
  if (error) return { error: error.message }
  await markSetupStep('about')
  revalidatePath('/our-club/about')
  revalidatePath('/', 'layout')
  return {}
}

export async function saveAboutPageContent(
  pageId: string | null,
  html: string,
): Promise<{ error?: string; newPageId?: string }> {
  const admin  = createServiceClient()
  const clubId = await requireClubId()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminAny = admin as any

  let newPageId: string | undefined
  if (pageId) {
    const { error } = await adminAny
      .from('pages')
      .update({ content: html, updated_at: new Date().toISOString() })
      .eq('id', pageId)
      .eq('club_id', clubId)
    if (error) return { error: (error as { message: string }).message }
  } else {
    const { data, error } = await adminAny
      .from('pages')
      .insert({ slug: 'about', title: 'About our club', content: html, club_id: clubId })
      .select('id')
      .single()
    if (error) return { error: (error as { message: string }).message }
    newPageId = (data as { id: string }).id
  }

  await markSetupStep('about')
  revalidatePath('/our-club/about')
  // Refresh the admin layout so the setup banner can mark "About our club" done
  revalidatePath('/', 'layout')
  return newPageId ? { newPageId } : {}
}
