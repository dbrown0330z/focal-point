-- Categories created without club_id were invisible to members (RLS needs club_id).
-- Backfill, then default club_id from the parent competition on insert.
update competition_categories cc
   set club_id = c.club_id
  from competitions c
 where c.id = cc.competition_id and cc.club_id is null and c.club_id is not null;

create or replace function set_category_club_id() returns trigger
language plpgsql as $$
begin
  if new.club_id is null then
    select club_id into new.club_id from competitions where id = new.competition_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_set_category_club_id on competition_categories;
create trigger trg_set_category_club_id before insert on competition_categories
  for each row execute function set_category_club_id();
