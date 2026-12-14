-- Competitions can opt in to judging/awarding per member skill level (club must have levels on).
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS uses_levels boolean NOT NULL DEFAULT false;
