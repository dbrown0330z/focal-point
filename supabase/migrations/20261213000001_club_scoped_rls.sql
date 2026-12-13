-- Make RLS club-scoped. Previously is_admin()/is_approved_member() were global:
-- an admin or member of ANY club could read/write every club's data through the
-- user-session client. New helpers take the row's club_id.

-- is_club_member(p_club_id) already exists. Keep fp_admin superadmin access on is_club_admin.
create or replace function public.is_club_admin(p_club_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.club_memberships
    where user_id = auth.uid() and club_id = p_club_id and role = 'admin' and membership_status = 'active')
    or coalesce((select is_fp_admin from public.profiles where id = auth.uid()), false)
$$;

-- Does the caller share an active club with profile `uid`? (optionally as admin of it)
create or replace function public.shares_club_with(uid uuid, as_admin boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.club_memberships mine
    join public.club_memberships theirs on theirs.club_id = mine.club_id
    where mine.user_id = auth.uid() and mine.membership_status = 'active'
      and (not as_admin or mine.role = 'admin')
      and theirs.user_id = uid)
  or (as_admin and coalesce((select is_fp_admin from public.profiles where id = auth.uid()), false))
$$;

-- Rewrite every policy that used the global helpers on a table that has club_id.
do $$
declare r record; q text; w text; roles text;
begin
  for r in
    select p.* from pg_policies p
    where p.schemaname = 'public'
      and (coalesce(p.qual,'') ~ '(is_admin|is_approved_member)\(\)' or coalesce(p.with_check,'') ~ '(is_admin|is_approved_member)\(\)')
      and exists (select 1 from information_schema.columns c
                  where c.table_schema='public' and c.table_name=p.tablename and c.column_name='club_id')
      and p.tablename not in ('profiles','clubs')
  loop
    q := r.qual; w := r.with_check;
    q := replace(replace(q, 'is_admin()', format('is_club_admin(%I.club_id)', r.tablename)),
                 'is_approved_member()', format('is_club_member(%I.club_id)', r.tablename));
    w := replace(replace(w, 'is_admin()', format('is_club_admin(%I.club_id)', r.tablename)),
                 'is_approved_member()', format('is_club_member(%I.club_id)', r.tablename));
    roles := array_to_string(r.roles, ',');
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
    execute format('create policy %I on public.%I as %s for %s to %s %s %s',
      r.policyname, r.tablename, r.permissive, r.cmd, roles,
      case when q is not null then 'using ('||q||')' else '' end,
      case when w is not null then 'with check ('||w||')' else '' end);
  end loop;
end $$;

-- documents/document_categories also OR in is_admin() -> already rewritten above.

-- profiles: global identity; scope by shared club membership
drop policy if exists "Admins can read all profiles" on public.profiles;
drop policy if exists "Admins can update any profile" on public.profiles;
drop policy if exists "profiles: member directory read" on public.profiles;
create policy "profiles: club admin read" on public.profiles for select to authenticated
  using (public.shares_club_with(id, true));
create policy "profiles: club admin update" on public.profiles for update to authenticated
  using (public.shares_club_with(id, true));
create policy "profiles: club member directory read" on public.profiles for select to authenticated
  using (public.shares_club_with(id, false));

-- clubs: admins may only write their own club
drop policy if exists "clubs: admin write" on public.clubs;
create policy "clubs: admin write" on public.clubs for all to authenticated
  using (public.is_club_admin(id)) with check (public.is_club_admin(id));

-- Open "true" policies that bypassed scoping (service role already bypasses RLS)
drop policy if exists "service role bypass" on public.resources;
drop policy if exists "service role bypass cats" on public.resource_categories;
drop policy if exists "members read competition defaults" on public.competition_defaults;
create policy "members read competition defaults" on public.competition_defaults for select to authenticated
  using (public.is_club_member(club_id) or public.is_club_admin(club_id));

-- members-only galleries: require membership of the gallery's club, not just a login
drop policy if exists "mg_members_read" on public.member_galleries;
create policy "mg_members_read" on public.member_galleries for select
  using (visibility = 'members_only' and public.is_club_member(club_id));
drop policy if exists "cgi_read" on public.club_gallery_images;
create policy "cgi_read" on public.club_gallery_images for select
  using (exists (select 1 from public.club_galleries g
    where g.id = club_gallery_images.gallery_id and g.archived_at is null
      and (g.visibility = 'public' or (g.visibility = 'members_only' and public.is_club_member(g.club_id)))));

-- no RLS at all previously; only the service client (judge portal) touches it
alter table public.judge_category_awards enable row level security;
