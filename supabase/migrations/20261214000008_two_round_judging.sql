-- Two-round judging: round 1 scores everything, admin advances the top N per category as finalists,
-- judges re-score only the finalists in round 2. Round-1 scores of finalists are kept in scores.round1_score.
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS judging_rounds        smallint NOT NULL DEFAULT 1 CHECK (judging_rounds IN (1, 2)),
  ADD COLUMN IF NOT EXISTS current_round         smallint NOT NULL DEFAULT 1 CHECK (current_round IN (1, 2)),
  ADD COLUMN IF NOT EXISTS finalists_per_category integer NOT NULL DEFAULT 3;

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS is_finalist boolean NOT NULL DEFAULT false;
ALTER TABLE scores      ADD COLUMN IF NOT EXISTS round1_score numeric;
