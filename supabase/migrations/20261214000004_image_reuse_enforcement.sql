-- Image re-entry rules (competitions.image_reuse_rule) need a competition type, and an image
-- must be free to re-enter once its earlier competition has finished.

alter table competitions
  add column if not exists competition_type text not null default 'digital'
    check (competition_type in ('digital', 'print'));

-- The old partial unique index blocked an image forever once submitted. Replace it with a trigger
-- that only blocks an image while its other entry is in a competition that is still running
-- (i.e. not cancelled and not yet published). After that, image_reuse_rule decides (app layer).
drop index if exists submissions_image_active_unique;

create or replace function enforce_image_single_active_competition()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'submitted' then
    perform pg_advisory_xact_lock(hashtext(new.image_id::text));
    if exists (
      select 1
      from submissions s
      join competitions c on c.id = s.competition_id
      where s.image_id = new.image_id
        and s.status = 'submitted'
        and s.id <> new.id
        and c.status not in ('cancelled', 'results_published')
    ) then
      raise exception 'image is already entered in another competition'
        using errcode = '23505';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists submissions_image_single_active on submissions;
create trigger submissions_image_single_active
  before insert or update of status, image_id on submissions
  for each row execute function enforce_image_single_active_competition();
