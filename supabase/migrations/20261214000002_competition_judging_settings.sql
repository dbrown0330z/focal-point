-- Judging settings chosen in the New Competition wizard that had no column yet.
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS number_of_judges     integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS acceptance_threshold numeric;
