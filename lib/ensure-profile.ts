import type { User } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Makes sure a `profiles` row exists for a signed-in user.
 *
 * Profiles are normally created by the `handle_new_user` trigger when the
 * auth user is inserted. When an auth user outlives its profile (e.g. a club
 * is created with an email that already had an auth account whose profile was
 * removed), the member side would treat a valid session as "not signed in".
 * This recreates the row from the auth user's data so the session works on
 * both the admin and member sides.
 */
export async function ensureProfile(user: User) {
  const admin = createServiceClient()
  const meta  = (user.user_metadata ?? {}) as Record<string, string | undefined>
  const email = user.email ?? ''

  const firstName   = meta.first_name ?? ''
  const lastName    = meta.last_name ?? ''
  const displayName =
    meta.display_name ||
    [firstName, lastName].filter(Boolean).join(' ') ||
    email.split('@')[0] ||
    'Member'

  await admin
    .from('profiles')
    .upsert(
      {
        id:           user.id,
        email,
        display_name: displayName,
        first_name:   firstName,
        last_name:    lastName || null,
        joined_at:    new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    )

  const { data } = await admin
    .from('profiles')
    .select('first_name, display_name, avatar_url')
    .eq('id', user.id)
    .single()
  return data
}
