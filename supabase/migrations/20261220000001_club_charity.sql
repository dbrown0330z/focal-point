-- Charity a club chooses to support with a share of its subscription fees.
-- Nullable: clubs that signed up before this existed, or have not chosen yet.
alter table public.clubs
  add column if not exists charity text
  check (charity in ('100-cameras', 'nature-photography-foundation'));
