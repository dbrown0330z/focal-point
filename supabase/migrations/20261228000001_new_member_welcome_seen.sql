-- One-time "welcome, here's where to start" card a member sees on first visit to the club homepage.
-- Per user per club (club_memberships is one row per user per club).
alter table public.club_memberships
  add column if not exists new_member_welcome_seen_at timestamptz;

-- Existing members already know their way around; only members who join from now on see it.
update public.club_memberships
   set new_member_welcome_seen_at = now()
 where new_member_welcome_seen_at is null;
