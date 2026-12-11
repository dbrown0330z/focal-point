-- Backfill profiles for auth users that have no profile row.
--
-- A club creator whose email already had an auth account (from an earlier
-- signup whose profile was removed) ended up with a club membership but no
-- profile. The member homepage treated that as "not signed in" and sent the
-- admin to the login page. The app now self-heals, but backfill existing rows.

insert into public.profiles (id, display_name, email, first_name, last_name, joined_at)
select
  u.id,
  coalesce(
    nullif(u.raw_user_meta_data->>'display_name', ''),
    split_part(u.email, '@', 1)
  ),
  u.email,
  coalesce(u.raw_user_meta_data->>'first_name', ''),
  coalesce(u.raw_user_meta_data->>'last_name', ''),
  u.created_at
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;
