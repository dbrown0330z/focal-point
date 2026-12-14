-- Awards-only judging records an award per image with no numeric score.
-- Allow scores.score to be NULL; the existing range check (score >= 1 and <= 100)
-- still applies to non-null values, since a CHECK passes on NULL.
alter table scores alter column score drop not null;
