-- Tracks the one-time welcome modal an admin sees on the admin dashboard.
-- Per user per club (club_memberships is already one row per user per club).
alter table public.club_memberships
  add column if not exists admin_welcome_seen_at timestamptz;

-- Existing admins have already found their way around; only new admins see it.
update public.club_memberships
   set admin_welcome_seen_at = now()
 where role = 'admin' and admin_welcome_seen_at is null;

-- Same idea for the one-time "this is your members' view" modal an admin sees
-- the first time they open the member portal before the site is activated.
alter table public.club_memberships
  add column if not exists member_welcome_seen_at timestamptz;

update public.club_memberships
   set member_welcome_seen_at = now()
 where role = 'admin' and member_welcome_seen_at is null;
