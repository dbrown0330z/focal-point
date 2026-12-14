-- Club-level default award list (Club Defaults > Recognition), used to pre-fill the New Competition wizard.
ALTER TABLE club_settings
  ADD COLUMN IF NOT EXISTS award_tiers jsonb;
