-- Club vote competitions: voting rules chosen in the wizard (preset = 'member-vote').
-- Existing competitions are untouched: simple-scored/salon are "Judged (scored)", awards-only is "Judged (awards only)".
ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS vote_settings jsonb;
