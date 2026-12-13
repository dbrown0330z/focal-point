import { createServiceClient }  from '@/lib/supabase/service'
import { getClubContext }        from '@/lib/club-context'
import AboutPageEditor           from './AboutPageEditor'
import { getSocialAccounts }     from '@/lib/social-accounts/actions'
import type { SocialAccount }    from '@/lib/social-accounts/types'

export const dynamic = 'force-dynamic'

type ClubInfo = {
  club_name:              string
  club_location:          string | null
  contact_email:          string | null
  website_url:            string | null
  facebook_url:           string | null
  instagram_url:          string | null
  annual_dues:            string | null
  join_fee:               string | null
  meeting_schedule:       string | null
  meeting_notes:          string | null
  founded_year:           number | null
  member_count_actual:    number | null
  join_open:              boolean
  panel_show_founded_year: boolean
  panel_show_member_count: boolean
  panel_show_schedule:     boolean
  panel_show_location:     boolean
  panel_show_instagram:    boolean
  panel_show_facebook:     boolean
  panel_show_join_button:  boolean
  panel_show_contact:      boolean
  panel_shown_social_ids:  string[]
}

export default async function AdminAboutPage() {
  const admin    = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminAny = admin as any
  const ctx      = await getClubContext()
  const clubId   = ctx?.clubId
  const clubSlug = ctx?.clubSlug ?? ''

  const [{ data: pageRaw }, { data: settingsRaw }, { count: memberCount }, socialAccounts] = await Promise.all([
    clubId
      ? (adminAny.from('pages').select('id, content').eq('slug', 'about').eq('club_id', clubId).maybeSingle() as Promise<{ data: { id: string; content: string | null } | null }>)
      : Promise.resolve({ data: null }),
    clubId
      ? (admin.from('club_settings').select(
          'club_name, club_location, contact_email, website_url, facebook_url, instagram_url, annual_dues, join_fee, meeting_schedule, meeting_notes, founded_year, join_open, panel_show_founded_year, panel_show_member_count, panel_show_schedule, panel_show_location, panel_show_instagram, panel_show_facebook, panel_show_join_button, panel_show_contact'
        ).eq('club_id', clubId).single() as unknown as Promise<{ data: ClubInfo | null }>)
      : Promise.resolve({ data: null }),
    clubId
      ? admin.from('club_memberships').select('id', { count: 'exact', head: true }).eq('club_id', clubId).eq('role', 'member').eq('membership_status', 'active')
      : Promise.resolve({ count: null }),
    getSocialAccounts(),
  ] as const)

  const clubInfo: ClubInfo = {
    club_name:              settingsRaw?.club_name              ?? 'Our Camera Club',
    club_location:          settingsRaw?.club_location          ?? null,
    contact_email:          settingsRaw?.contact_email          ?? null,
    website_url:            settingsRaw?.website_url            ?? null,
    facebook_url:           settingsRaw?.facebook_url           ?? null,
    instagram_url:          settingsRaw?.instagram_url          ?? null,
    annual_dues:            settingsRaw?.annual_dues            ?? null,
    join_fee:               settingsRaw?.join_fee               ?? null,
    meeting_schedule:       settingsRaw?.meeting_schedule       ?? null,
    meeting_notes:          settingsRaw?.meeting_notes          ?? null,
    founded_year:           settingsRaw?.founded_year           ?? null,
    member_count_actual:    memberCount ?? null,
    join_open:              settingsRaw?.join_open              ?? true,
    panel_show_founded_year: settingsRaw?.panel_show_founded_year ?? false,
    panel_show_member_count: settingsRaw?.panel_show_member_count ?? false,
    panel_show_schedule:     settingsRaw?.panel_show_schedule    ?? false,
    panel_show_location:     settingsRaw?.panel_show_location    ?? false,
    panel_show_instagram:    settingsRaw?.panel_show_instagram   ?? false,
    panel_show_facebook:     settingsRaw?.panel_show_facebook    ?? false,
    panel_show_join_button:  settingsRaw?.panel_show_join_button ?? true,
    panel_show_contact:      settingsRaw?.panel_show_contact     ?? true,
    panel_shown_social_ids:  settingsRaw?.panel_shown_social_ids  ?? [],
  }

  return (
    <AboutPageEditor
      pageId={pageRaw?.id ?? null}
      initialContent={pageRaw?.content ?? [
        '<h2>Who we are</h2>',
        '<p>We’re a community of photographers who share a passion for the craft — from beginners picking up a camera for the first time to experienced shooters with years behind the lens. Whatever your skill level, you’ll find a welcoming and supportive group here.</p>',
        '<h2>What we do</h2>',
        '<p>Our club meets regularly for monthly competitions, guest presentations, and critique sessions. We also run field trips, workshops, and social events throughout the year — a mix of learning, fun, and time spent making photographs together.</p>',
        '<h2>Who we’re for</h2>',
        '<p>Any photographer, any gear, any genre. Landscape, portrait, street, wildlife, macro — whatever you shoot, you’ll find kindred spirits here.</p>',
      ].join('')}
      clubInfo={clubInfo}
      socialAccounts={socialAccounts}
      clubSlug={clubSlug}
    />
  )
}
