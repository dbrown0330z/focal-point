-- Round 2 judging window for two-round competitions.
-- Round 1 uses judging_opens_at / judging_closes_at; round 2 uses these.
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS round2_opens_at  timestamptz,
  ADD COLUMN IF NOT EXISTS round2_closes_at timestamptz;
