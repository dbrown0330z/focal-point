import { createServiceClient } from '@/lib/supabase/service'

export const DEFAULT_CLUB_TIMEZONE = 'America/New_York'

/** The club's IANA time zone (club_settings.timezone). */
export async function getClubTimezone(clubId: string): Promise<string> {
  const { data } = await createServiceClient()
    .from('club_settings').select('timezone').eq('club_id', clubId).maybeSingle()
  return (data as { timezone?: string | null } | null)?.timezone || DEFAULT_CLUB_TIMEZONE
}
